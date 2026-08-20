export class GetSystemInfoQuery {
  constructor({ stage = 'dev' }) {
    this._stage = stage;
  }

  async execute() {
    return {
      version: '1.0.0',
      environment: this._stage,
      features: {
        fileUpload: true,
        emailNotifications: true,
        smsNotifications: false,
        advancedReporting: true,
        multiTenant: true,
        apiAccess: true
      },
      limits: {
        maxFileSize: 10485760,
        maxUsersPerOrg: 100,
        maxStoragePerOrg: 1073741824,
        apiRateLimit: 1000
      },
      supportedFileTypes: ['pdf', 'doc', 'docx', 'csv', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'gif', 'txt'],
      timezone: 'UTC',
      currency: 'USD'
    };
  }
}
