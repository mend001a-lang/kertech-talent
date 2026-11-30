const session = require("express-session");

class SQLiteStore extends session.Store {
    constructor(db) {
        super();
        this.db = db;
    }

    initialiser(callback) {
        this.db.run(`
            CREATE TABLE IF NOT EXISTS sessions (
                sid PRIMARY KEY,
                expired,
                sess
            )
        `, callback);
    }
        set(sid, sess, callback) {
        let expired;
        let contenu;

        try {
            expired = new Date(sess.cookie.expires).getTime();

            if (!Number.isFinite(expired)) {
                throw new Error("Expiration de session invalide");
            }

            contenu = JSON.stringify(sess);
        } catch (err) {
            return callback(err);
        }

        this.db.run(
            `INSERT OR REPLACE INTO sessions (sid, expired, sess)
             VALUES (?, ?, ?)`,
            [sid, expired, contenu],
            callback
        );
    }

    get(sid, callback) {
        this.db.get(
            `SELECT sess FROM sessions
             WHERE sid = ? AND expired > ?`,
            [sid, Date.now()],
            (err, ligne) => {
                if (err) return callback(err);
                if (!ligne) return callback(null, null);

                let sess;

                try {
                    sess = JSON.parse(ligne.sess);
                } catch (err) {
                    return callback(err);
                }

                callback(null, sess);
            }
        );
    }

        destroy(sid, callback) {
        this.db.run(
            "DELETE FROM sessions WHERE sid = ?",
            [sid],
            callback
        );
    }
        touch(sid, sess, callback) {
        const expired = new Date(sess?.cookie?.expires).getTime();

        if (!Number.isFinite(expired)) {
            return callback(new Error("Expiration de session invalide"));
        }

        this.db.run(
            `UPDATE sessions
             SET expired = ?
             WHERE sid = ? AND expired > ?`,
            [expired, sid, Date.now()],
            callback
        );
    }

    nettoyerSessionsExpirees(callback) {
    this.db.run(
        "DELETE FROM sessions WHERE expired <= ?",
        [Date.now()],
        callback
    );
}
}



module.exports = SQLiteStore;