import {
  A2pAlreadyActiveError,
  A2pSoleProprietorNotSupportedError,
  A2pRegistrationNotFoundError,
  A2pCampaignNotResubmittableError,
  A2pSmsNotApprovedError,
  A2pMockRegistrationBlockedError
} from '../communications.errors.js';

export const CAMPAIGN_FAILURE_THRESHOLD = 5;

export class A2pRegistrationEntity {
  constructor({
    id,
    organizationId,
    status,
    customerProfileSid,
    trustProductSid,
    endUserBizInfoSid,
    endUserAuthRepSid,
    addressSid,
    supportingDocSid,
    trustProductEndUserSid,
    customerProfileStatus,
    trustProductStatus,
    brandSid,
    brandStatus,
    messagingServiceSid,
    campaignSid,
    campaignStatus,
    campaignFailureCount,
    phoneNumberSid,
    phoneNumber,
    wizardPayload,
    wizardRawData,
    errorMessage,
    isMock,
    createdAt,
    updatedAt
  }) {
    this.id = id;
    this.organizationId = organizationId;
    this.status = status;
    this.customerProfileSid = customerProfileSid;
    this.trustProductSid = trustProductSid;
    this.endUserBizInfoSid = endUserBizInfoSid;
    this.endUserAuthRepSid = endUserAuthRepSid;
    this.addressSid = addressSid;
    this.supportingDocSid = supportingDocSid;
    this.trustProductEndUserSid = trustProductEndUserSid;
    this.customerProfileStatus = customerProfileStatus;
    this.trustProductStatus = trustProductStatus;
    this.brandSid = brandSid;
    this.brandStatus = brandStatus;
    this.messagingServiceSid = messagingServiceSid;
    this.campaignSid = campaignSid;
    this.campaignStatus = campaignStatus;
    this.campaignFailureCount = campaignFailureCount ?? 0;
    this.phoneNumberSid = phoneNumberSid;
    this.phoneNumber = phoneNumber;
    this.wizardPayload = wizardPayload;
    this.wizardRawData = wizardRawData;
    this.errorMessage = errorMessage;
    this.isMock = isMock ?? false;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static assertCanRegister(registration) {
    // Allow overwriting a mock registration with a real one at any time.
    if (
      registration &&
      !registration.isMock &&
      !['DRAFT', 'SUBMITTING', 'FAILED', 'BRAND_FAILED'].includes(registration.status)
    ) {
      throw new A2pAlreadyActiveError(`A2P registration already exists with status: ${registration.status}`);
    }
  }

  static assertCanRegisterMock(registration) {
    if (registration && !registration.isMock) {
      // Allow mock to overwrite a real registration only if it is in a terminal failed state.
      const overwriteable = ['FAILED', 'BRAND_FAILED', 'DRAFT'].includes(registration.status);
      if (!overwriteable) {
        throw new A2pMockRegistrationBlockedError();
      }
    }
    // Existing mock registrations can always be overwritten (idempotent for dev testing).
  }

  static assertEinRequired(profileNeeds) {
    if (!profileNeeds?.hasEin) {
      throw new A2pSoleProprietorNotSupportedError();
    }
  }

  static assertCanResubmitCampaign(registration) {
    if (!registration) {
      throw new A2pRegistrationNotFoundError();
    }
    if (registration.status !== 'CAMPAIGN_FAILED') {
      throw new A2pCampaignNotResubmittableError(`Campaign cannot be resubmitted from status: ${registration.status}`);
    }
  }

  static assertCanSendSms(registration) {
    if (!registration) {
      throw new A2pSmsNotApprovedError(
        'SMS sending requires a completed A2P 10DLC brand and campaign registration. No registration found for this organization.'
      );
    }
    if (registration.isMock) {
      throw new A2pSmsNotApprovedError(
        'SMS sending is not available for mock A2P registrations. Complete a real registration to enable SMS.'
      );
    }
    if (registration.status === 'BRAND_FAILED') {
      throw new A2pSmsNotApprovedError(
        'SMS sending is blocked: the A2P brand registration was rejected by the carrier.'
      );
    }
    if (registration.status === 'CAMPAIGN_FAILED') {
      throw new A2pSmsNotApprovedError(
        'SMS sending is blocked: the A2P campaign registration was rejected by the carrier.'
      );
    }
    if (registration.status !== 'ACTIVE' || registration.brandStatus !== 'APPROVED') {
      throw new A2pSmsNotApprovedError(
        'SMS sending is blocked: the A2P brand and campaign registration is still pending carrier approval.'
      );
    }
    if (!registration.campaignSid || !registration.messagingServiceSid) {
      throw new A2pSmsNotApprovedError(
        'SMS sending is blocked: no approved campaign or messaging service is configured for this organization.'
      );
    }
    if (registration.campaignStatus !== 'VERIFIED') {
      throw new A2pSmsNotApprovedError(
        'SMS sending is blocked: the A2P campaign is still pending carrier verification.'
      );
    }
  }

  static assertCanAttemptSend(registration) {
    if (!registration) {
      throw new A2pSmsNotApprovedError(
        'SMS sending requires an A2P registration. Complete the A2P setup for this organization to enable SMS.'
      );
    }
    if (!registration.messagingServiceSid) {
      throw new A2pSmsNotApprovedError(
        'SMS sending is not yet configured: no messaging service is associated with this organization. Complete the A2P wizard to provision one.'
      );
    }
  }

  needsCustomerProfileSync() {
    if (!this.customerProfileSid) return false;
    if (this.customerProfileStatus === 'twilio-approved' || this.customerProfileStatus === 'twilio-rejected') return false;
    return true;
  }

  needsTrustProductSync() {
    if (!this.trustProductSid) return false;
    if (this.trustProductStatus === 'twilio-approved' || this.trustProductStatus === 'twilio-rejected') return false;
    return true;
  }

  isBrandPending() {
    return this.brandSid && !['APPROVED', 'FAILED'].includes(this.brandStatus);
  }

  isBrandApproved() {
    return this.brandStatus === 'APPROVED';
  }

  canAttemptCampaignCreation() {
    return (
      this.isBrandApproved() &&
      !this.campaignSid &&
      ['PENDING_BRAND_APPROVAL', 'CAMPAIGN_FAILED'].includes(this.status) &&
      this.campaignFailureCount < CAMPAIGN_FAILURE_THRESHOLD
    );
  }

  needsCampaignVerificationSync() {
    return Boolean(this.campaignSid) && this.campaignStatus !== 'VERIFIED';
  }

  toJSON() {
    return {
      id: this.id,
      organizationId: this.organizationId,
      status: this.status,
      customerProfileSid: this.customerProfileSid,
      trustProductSid: this.trustProductSid,
      endUserBizInfoSid: this.endUserBizInfoSid,
      endUserAuthRepSid: this.endUserAuthRepSid,
      addressSid: this.addressSid,
      supportingDocSid: this.supportingDocSid,
      trustProductEndUserSid: this.trustProductEndUserSid,
      customerProfileStatus: this.customerProfileStatus,
      trustProductStatus: this.trustProductStatus,
      brandSid: this.brandSid,
      brandStatus: this.brandStatus,
      messagingServiceSid: this.messagingServiceSid,
      campaignSid: this.campaignSid,
      campaignStatus: this.campaignStatus,
      phoneNumberSid: this.phoneNumberSid,
      phoneNumber: this.phoneNumber,
      wizardRawData: this.wizardRawData,
      errorMessage: this.errorMessage,
      isMock: this.isMock,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
