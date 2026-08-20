import { readFileSync } from 'fs';

const sslCa = process.env.DATABASE_SSL_CA ? readFileSync(process.env.DATABASE_SSL_CA).toString() : null;

const config = {
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  host: process.env.DATABASE_HOST,
  port: parseInt(process.env.DATABASE_PORT),
  dialect: process.env.DIALECT,
  dialectOptions: {
    connectTimeout: 30000,
    ...(process.env.DATABASE_SSL !== 'false'
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
            ...(sslCa ? { ca: sslCa } : {})
          }
        }
      : {})
  }
};

export default new Proxy(
  {},
  {
    get: function (target, environment) {
      return config;
    }
  }
);
