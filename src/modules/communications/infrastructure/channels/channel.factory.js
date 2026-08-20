import { SmsChannel } from './sms.channel.js';

const CHANNEL_ADAPTERS = {
  sms: SmsChannel
};

export function getChannelAdapter(channel) {
  const Adapter = CHANNEL_ADAPTERS[channel];
  if (!Adapter) {
    throw new Error(
      `No channel adapter registered for '${channel}'. Supported: ${Object.keys(CHANNEL_ADAPTERS).join(', ')}`
    );
  }
  return new Adapter();
}
