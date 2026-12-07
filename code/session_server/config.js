// Settings used by the different parts of the server

module.exports = {
    port: 3000,
    databaseUrl: process.env.DATABASE_URL,
    // How long a token lasts before the user has to log in again (one hour)
    tokenExpirySeconds: 60 * 60
};
