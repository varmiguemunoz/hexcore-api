import { ENV } from '../../../../shared/infrastructure/config/env.js';
import { A2pRegistrationEntity } from '../../domain/entities/a2p-registration.entity.js';
import { A2pRegistrationError, mapTwilioError } from '../../domain/communications.errors.js';
import {
  createCustomerProfile,
  createEndUser,
  attachEntityToCustomerProfile,
  createAddress,
  createSupportingDocument,
  evaluateCustomerProfile,
  submitCustomerProfile,
  createTrustProduct,
  attachEntityToTrustProduct,
  evaluateTrustProduct,
  submitTrustProduct,
  createBrandRegistration,
  createMessagingService,
  purchasePhoneNumber,
  addPhoneToMessagingService
} from '../../../../shared/infrastructure/sms/twilio-trusthub.client.js';

export class RegisterA2pCommand {
  constructor({ commRepo, unitOfWork }) {
    this._commRepo = commRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({
    organizationId,
    profileNeeds,
    business,
    address,
    authorizedRep,
    campaign,
    phoneNumber,
    wizardRawData,
    attestedByUserId
  }) {
    A2pRegistrationEntity.assertEinRequired(profileNeeds);

    const existing = await this._commRepo.getA2pRegistration({ organizationId });
    A2pRegistrationEntity.assertCanRegister(existing);

    const ownerEmail = await this._commRepo.getOrgOwnerEmail({ organizationId });
    const monitoringEmail = ownerEmail || business.email;

    let reg = await this._unitOfWork.run(async (transaction) => {
      const upserted = await this._commRepo.upsertA2pRegistration(
        {
          organizationId,
          data: {
            status: 'SUBMITTING',
            errorMessage: null,
            wizardPayload: { profileNeeds, business, address, authorizedRep, campaign, phoneNumber },
            wizardRawData: wizardRawData ?? null
          }
        },
        { transaction }
      );

      await this._commRepo.createA2pConsentAttestation(
        {
          organizationId,
          leadSource: campaign.leadSource,
          leadSourceDescription: campaign.leadSourceDescription,
          consentConfirmed: campaign.consentConfirmed,
          campaignSnapshot: {
            useCase: campaign.useCase,
            description: campaign.description,
            messageFlow: campaign.messageFlow,
            messageSamples: campaign.messageSamples,
            hasEmbeddedLinks: campaign.hasEmbeddedLinks,
            hasEmbeddedPhone: campaign.hasEmbeddedPhone,
            optInKeywords: campaign.optInKeywords,
            optOutKeywords: campaign.optOutKeywords,
            helpKeywords: campaign.helpKeywords,
            optInMessage: campaign.optInMessage,
            optOutMessage: campaign.optOutMessage,
            helpMessage: campaign.helpMessage,
            privacyPolicyUrl: campaign.privacyPolicyUrl,
            termsAndConditionsUrl: campaign.termsAndConditionsUrl
          },
          attestedByUserId
        },
        { transaction }
      );

      return upserted;
    });

    try {
      if (!reg.customerProfileSid) {
        const profile = await createCustomerProfile({
          friendlyName: `${business.legalName} Customer Profile`,
          email: monitoringEmail
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { customerProfileSid: profile.sid }
        });
      }

      if (!reg.endUserBizInfoSid) {
        const bizUser = await createEndUser({
          friendlyName: `${business.legalName} Business Info`,
          type: 'customer_profile_business_information',
          attributes: {
            business_name: business.legalName,
            business_registration_identifier: 'EIN',
            business_registration_number: business.ein,
            business_type: business.type,
            business_identity: 'direct_customer',
            business_industry: business.industry,
            website_url: business.website || '',
            business_regions_of_operation: 'USA_AND_CANADA'
          }
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { endUserBizInfoSid: bizUser.sid }
        });
      }
      await attachEntityToCustomerProfile({
        customerProfileSid: reg.customerProfileSid,
        objectSid: reg.endUserBizInfoSid
      });

      if (!reg.endUserAuthRepSid) {
        const authRep = await createEndUser({
          friendlyName: `${authorizedRep.firstName} ${authorizedRep.lastName}`,
          type: 'authorized_representative_1',
          attributes: {
            first_name: authorizedRep.firstName,
            last_name: authorizedRep.lastName,
            email: authorizedRep.email,
            phone_number: authorizedRep.phone,
            business_title: authorizedRep.title,
            job_position: authorizedRep.jobPosition
          }
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { endUserAuthRepSid: authRep.sid }
        });
      }
      await attachEntityToCustomerProfile({
        customerProfileSid: reg.customerProfileSid,
        objectSid: reg.endUserAuthRepSid
      });

      if (!reg.addressSid) {
        const addr = await createAddress({
          customerName: business.legalName,
          street: address.street,
          city: address.city,
          region: address.state,
          postalCode: address.zipCode,
          isoCountry: address.country || 'US'
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { addressSid: addr.sid }
        });
      }

      if (!reg.supportingDocSid) {
        const doc = await createSupportingDocument({
          friendlyName: `${business.legalName} Address`,
          addressSid: reg.addressSid
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { supportingDocSid: doc.sid }
        });
      }
      await attachEntityToCustomerProfile({
        customerProfileSid: reg.customerProfileSid,
        objectSid: reg.supportingDocSid
      });

      if (ENV.TWILIO_PRIMARY_CUSTOMER_PROFILE_SID) {
        await attachEntityToCustomerProfile({
          customerProfileSid: reg.customerProfileSid,
          objectSid: ENV.TWILIO_PRIMARY_CUSTOMER_PROFILE_SID
        });
      }

      const profileEvaluation = await evaluateCustomerProfile({ customerProfileSid: reg.customerProfileSid });
      if (profileEvaluation.status !== 'compliant') {
        throw new Error(
          `Customer profile evaluation failed (${profileEvaluation.status}): ${JSON.stringify(profileEvaluation.results ?? [])}`
        );
      }
      await submitCustomerProfile({ customerProfileSid: reg.customerProfileSid });

      if (!reg.trustProductSid) {
        const trustProduct = await createTrustProduct({
          friendlyName: `${business.legalName} A2P Trust Product`,
          email: monitoringEmail
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { trustProductSid: trustProduct.sid }
        });
      }

      if (!reg.trustProductEndUserSid) {
        const brandVettingAttributes = {
          company_type: business.companyType,
          brand_contact_email: business.email,
          website_url: business.website || ''
        };
        if (business.companySize) {
          brandVettingAttributes.company_size = business.companySize;
        }
        if (business.socialMediaUrls?.length) {
          brandVettingAttributes.social_media_profile_urls = business.socialMediaUrls;
        }

        const msgProfileUser = await createEndUser({
          friendlyName: `${business.legalName} A2P Messaging Profile`,
          type: 'us_a2p_messaging_profile_information',
          attributes: brandVettingAttributes
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { trustProductEndUserSid: msgProfileUser.sid }
        });
      }
      await attachEntityToTrustProduct({
        trustProductSid: reg.trustProductSid,
        objectSid: reg.trustProductEndUserSid
      });

      await attachEntityToTrustProduct({
        trustProductSid: reg.trustProductSid,
        objectSid: reg.customerProfileSid
      });

      const trustEvaluation = await evaluateTrustProduct({ trustProductSid: reg.trustProductSid });
      if (trustEvaluation.status !== 'compliant') {
        throw new Error(
          `Trust product evaluation failed (${trustEvaluation.status}): ${JSON.stringify(trustEvaluation.results ?? [])}`
        );
      }
      await submitTrustProduct({ trustProductSid: reg.trustProductSid });

      if (!reg.brandSid || reg.brandStatus === 'FAILED') {
        const brand = await createBrandRegistration({
          customerProfileBundleSid: reg.customerProfileSid,
          a2pProfileBundleSid: reg.trustProductSid
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { brandSid: brand.sid, brandStatus: brand.status }
        });
      }

      if (!reg.messagingServiceSid) {
        const svc = await createMessagingService({
          friendlyName: `${business.legalName} Messaging Service`,
          organizationId
        });
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { messagingServiceSid: svc.sid }
        });
      }

      if (!reg.phoneNumberSid) {
        const pn = await purchasePhoneNumber({ phoneNumber: phoneNumber.number });
        // Persist SID immediately so a retry can skip re-purchase if addPhoneToMessagingService fails.
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { phoneNumberSid: pn.sid, phoneNumber: phoneNumber.number }
        });
        await addPhoneToMessagingService({
          messagingServiceSid: reg.messagingServiceSid,
          phoneNumberSid: pn.sid
        });
      }

      if (reg.status !== 'PENDING_BRAND_APPROVAL') {
        reg = await this._commRepo.updateA2pRegistration({
          organizationId,
          data: { status: 'PENDING_BRAND_APPROVAL' }
        });
      }

      return reg.toJSON();
    } catch (error) {
      const userMessage = mapTwilioError(error.message);
      await this._commRepo.updateA2pRegistration({
        organizationId,
        data: { errorMessage: userMessage }
      });
      throw new A2pRegistrationError(userMessage);
    }
  }
}
