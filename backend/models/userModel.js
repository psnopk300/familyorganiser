const Datastore = require('gray-nedb');

class userDAO {
  constructor(dbFilePath) {
    if (dbFilePath) {
      this.db = new Datastore({
        filename: dbFilePath,
        autoload: true
      });
    } else {
      this.db = new Datastore();
    }
  }

  init() {
    this.db.count({}, (err, count) => {
      if (err || count > 0) {
        console.log('User database already initialized or error occurred');
        return;
      }
      return this;
    });
  }

  // ✅ create with callback (used by registration)
  create(newUser, cb) {
    this.db.insert(newUser, (err, insertedUser) => {
      if (err) {
        console.log("Can't insert user: ", newUser.username, err);
        if (cb) cb(err, null);
        return;
      }
      console.log('User created:', insertedUser);
      if (cb) cb(null, insertedUser);
    });
  }

  lookup(user, family, cb) {
    console.log('Looking up user:', user, 'in family:', family);
    this.db.find({ username: user, familyId: family }, (err, entries) => {
      if (err) {
        console.log(err);
        return cb(err, null);
      }
      if (!entries || entries.length === 0) {
        return cb(null, null);
      }
      return cb(null, entries[0]);
    });
  }

  getUserById(id, cb) {
    this.db.find({ _id: id }, (err, entries) => {
      if (err) return cb(err, null);
      if (!entries || entries.length === 0) return cb(null, null);
      return cb(null, entries[0]);
    });
  }

  getAllUsersInFamily(family) {
    return new Promise((resolve, reject) => {
      this.db.find({ familyId: family }, (err, users) => {
        if (err) reject(err);
        else resolve(users);
      });
    });
  }

  getAllUsers() {
    return new Promise((resolve, reject) => {
      this.db.find({}, (err, users) => {
        if (err) reject(err);
        else {
          // strip any sensitive fields if needed
          const safeUsers = users.map(u => {
            const { hash, salt, ...safe } = u;
            return safe;
          });
          resolve(safeUsers);
        }
      });
    });
  }

  updateUser(id, updateData) {
    return new Promise((resolve, reject) => {
      this.db.update(
        { _id: id },
        { $set: updateData },
        {},
        (err, numReplaced) => {
          if (err) reject(err);
          else {
            console.log(`User ${id} updated, ${numReplaced} docs modified`);
            resolve(numReplaced);
          }
        }
      );
    });
  }

  // old version by username – you can leave it if used elsewhere
  deleteUser(username) {
    return new Promise((resolve, reject) => {
      this.db.remove({ username }, {}, (err, numRemoved) => {
        if (err) reject(err);
        else {
          console.log(`User ${username} deleted, ${numRemoved} docs removed`);
          resolve(numRemoved);
        }
      });
    });
  }

  // ✅ new version: delete by _id for the React SPA
  deleteUserById(id) {
    return new Promise((resolve, reject) => {
      this.db.remove({ _id: id }, {}, (err, numRemoved) => {
        if (err) reject(err);
        else {
          console.log(`User _id=${id} deleted, ${numRemoved} docs removed`);
          resolve(numRemoved);
        }
      });
    });
  }
}

const dao = new userDAO('./data/users.db');
dao.init();
module.exports = dao;
