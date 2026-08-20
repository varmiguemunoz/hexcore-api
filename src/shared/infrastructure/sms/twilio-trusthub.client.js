import twilio from 'twilio';
import { ENV } from '../config/env.js';

const SECONDARY_CUSTOMER_PROFILE_POLICY_SID = 'RNdfbf3fae0e1107f8aded0e7cead80bf5';
const A2P_TRUST_PRODUCT_POLICY_SID = 'RNb0d4771c2c98518d916a3d4cd70a8f8b';

let _client = null;

function getClient() {
  if (!_client) {
    _client = twilio(ENV.TWILIO_ACCOUNT_SID, ENV.TWILIO_AUTH_TOKEN);
  }
  return _client;
}

export async function searchAvailablePhoneNumbers({ areaCode, limit = 20 }) {
  const client = getClient();
  const params = { limit };
  if (areaCode) params.areaCode = areaCode;
  const numbers = await client.availablePhoneNumbers('US').local.list(params);
  return numbers.map((n) => ({
    phoneNumber: n.phoneNumber,
    friendlyName: n.friendlyName,
    locality: n.locality,
    region: n.region,
    isoCountry: n.isoCountry,
    capabilities: n.capabilities
  }));
}

export async function createCustomerProfile({ friendlyName, email }) {
  const client = getClient();
  return client.trusthub.v1.customerProfiles.create({
    friendlyName,
    email,
    policySid: SECONDARY_CUSTOMER_PROFILE_POLICY_SID
  });
}

export async function createEndUser({ friendlyName, type, attributes }) {
  const client = getClient();
  return client.trusthub.v1.endUsers.create({ friendlyName, type, attributes });
}

export async function attachEntityToCustomerProfile({ customerProfileSid, objectSid }) {
  const client = getClient();
  try {
    return await client.trusthub.v1
      .customerProfiles(customerProfileSid)
      .customerProfilesEntityAssignments.create({ objectSid });
  } catch (err) {
    // Twilio returns 409/duplicate when the entity is already attached — safe to ignore for idempotent retries.
    if (err?.status === 409 || /already/i.test(err?.message || '')) return null;
    throw err;
  }
}

export async function createAddress({ customerName, street, city, region, postalCode, isoCountry }) {
  const client = getClient();
  return client.addresses.create({ customerName, street, city, region, postalCode, isoCountry });
}

export async function createSupportingDocument({ friendlyName, addressSid }) {
  const client = getClient();
  return client.trusthub.v1.supportingDocuments.create({
    friendlyName,
    type: 'customer_profile_address',
    attributes: { address_sids: addressSid }
  });
}

export async function evaluateCustomerProfile({ customerProfileSid }) {
  const client = getClient();
  const evaluation = await client.trusthub.v1
    .customerProfiles(customerProfileSid)
    .customerProfilesEvaluations.create({ policySid: SECONDARY_CUSTOMER_PROFILE_POLICY_SID });
  return evaluation;
}

export async function submitCustomerProfile({ customerProfileSid }) {
  const client = getClient();
  return client.trusthub.v1.customerProfiles(customerProfileSid).update({ status: 'pending-review' });
}

export async function getCustomerProfile({ customerProfileSid }) {
  const client = getClient();
  return client.trusthub.v1.customerProfiles(customerProfileSid).fetch();
}

export async function createTrustProduct({ friendlyName, email }) {
  const client = getClient();
  return client.trusthub.v1.trustProducts.create({
    friendlyName,
    email,
    policySid: A2P_TRUST_PRODUCT_POLICY_SID
  });
}

export async function attachEntityToTrustProduct({ trustProductSid, objectSid }) {
  const client = getClient();
  try {
    return await client.trusthub.v1.trustProducts(trustProductSid).trustProductsEntityAssignments.create({ objectSid });
  } catch (err) {
    if (err?.status === 409 || /already/i.test(err?.message || '')) return null;
    throw err;
  }
}

export async function evaluateTrustProduct({ trustProductSid }) {
  const client = getClient();
  return client.trusthub.v1
    .trustProducts(trustProductSid)
    .trustProductsEvaluations.create({ policySid: A2P_TRUST_PRODUCT_POLICY_SID });
}

export async function submitTrustProduct({ trustProductSid }) {
  const client = getClient();
  return client.trusthub.v1.trustProducts(trustProductSid).update({ status: 'pending-review' });
}

export async function getTrustProduct({ trustProductSid }) {
  const client = getClient();
  return client.trusthub.v1.trustProducts(trustProductSid).fetch();
}

export async function createBrandRegistration({ customerProfileBundleSid, a2pProfileBundleSid }) {
  const client = getClient();
  return client.messaging.v1.brandRegistrations.create({
    customerProfileBundleSid,
    a2PProfileBundleSid: a2pProfileBundleSid
  });
}

export async function createMockBrandRegistration({ customerProfileBundleSid, a2pProfileBundleSid }) {
  const client = getClient();
  return client.messaging.v1.brandRegistrations.create({
    customerProfileBundleSid,
    a2PProfileBundleSid: a2pProfileBundleSid,
    mock: true
  });
}

export async function getBrandRegistration({ brandSid }) {
  const client = getClient();
  return client.messaging.v1.brandRegistrations(brandSid).fetch();
}

export async function createMessagingService({ friendlyName, organizationId }) {
  const client = getClient();
  const inboundRequestUrl = `${ENV.APP_BASE_URL}/api/v1/communications/webhooks/sms/${organizationId}`;
  return client.messaging.v1.services.create({ friendlyName, inboundRequestUrl });
}

export async function createCampaign({
  messagingServiceSid,
  brandRegistrationSid,
  description,
  messageSamples,
  usAppToPersonUsecase,
  hasEmbeddedLinks,
  hasEmbeddedPhone,
  messageFlow,
  optInKeywords,
  optOutKeywords,
  helpKeywords,
  optInMessage,
  optOutMessage,
  helpMessage,
  privacyPolicyUrl,
  termsAndConditionsUrl
}) {
  const client = getClient();
  return client.messaging.v1.services(messagingServiceSid).usAppToPerson.create({
    brandRegistrationSid,
    description,
    messageSamples,
    usAppToPersonUsecase,
    hasEmbeddedLinks,
    hasEmbeddedPhone,
    messageFlow,
    optInKeywords,
    optOutKeywords,
    helpKeywords,
    optInMessage,
    optOutMessage,
    helpMessage,
    privacyPolicyUrl,
    termsAndConditionsUrl
  });
}

export async function getCampaign({ messagingServiceSid, campaignSid }) {
  const client = getClient();
  return client.messaging.v1.services(messagingServiceSid).usAppToPerson(campaignSid).fetch();
}

export async function purchasePhoneNumber({ phoneNumber }) {
  const client = getClient();
  return client.incomingPhoneNumbers.create({ phoneNumber });
}

export async function addPhoneToMessagingService({ messagingServiceSid, phoneNumberSid }) {
  const client = getClient();
  return client.messaging.v1.services(messagingServiceSid).phoneNumbers.create({ phoneNumberSid });
}
