const familyorganiserDAO = require('../models/foModel');
const userDAO = require('../models/userModel.js');
const utils = require("../lib/utils");
const db = new familyorganiserDAO("./data/events.db");
db.init();


exports.json_events_endpoint = (req, res) => {
  db.getAllEvents().then((list) => {
    res.json(list);
  });
};

exports.json_users_endpoint = (req, res) => {
  userDAO.getAllUsers().then((users) => {
    res.json(users);
  });
};

exports.process_new_user = (req, res, next) => {
  const user = req.body.username;
  const password = req.body.password;

  if (!user || !password) {
    return res
      .status(400)
      .json({ success: false, msg: 'Username and password are required' });
  }

  userDAO.db.findOne({ username: user }, (err, existingUser) => {
    if (err) {
      console.error('Error checking existing user:', err);
      return res.status(500).json({ success: false, msg: 'Server error' });
    }

    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, msg: 'That username is already taken' });
    }

    // 🔒 2) Generate a brand-new familyId for this registration
    // (ignore any familyId the client might have sent)
    const generatedFamilyId = `family_${user.toLowerCase()}_${Date.now().toString(36)}`;

    const saltHash = utils.genPassword(password);
    const salt = saltHash.salt;
    const hash = saltHash.hash;

    const newUser = {
      username: user,
      hash: hash,
      salt: salt,
      familyId: generatedFamilyId,
      role: 'administrator', // first user in a family is admin
      createdAt: new Date().toISOString(),
    };

    console.log('Creating user from /register:', newUser);

    userDAO.create(newUser, function (err, createdUser) {
      if (err) {
        console.error('Error creating user:', err);
        return res
          .status(500)
          .json({ success: false, msg: 'Error creating user' });
      }
      return res.json({ success: true, user: createdUser });
    });
  });
};


exports.handle_login = (req, res) => {
  const { username, password } = req.body;
  console.log(`Login attempt by ${username}`);


  userDAO.db.findOne({ username: username }, (err, user) => {
    if (err) {
      console.error('DB error:', err);
      return res.status(500).json({ success: false, msg: 'Server error' });
    }
    if (!user) {
      console.log('User not found:', username);
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }

    const isValid = utils.validPassword(password, user.hash, user.salt);
    if (!isValid) {
      console.log('Invalid password for user:', username);
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }


    const tokenObject = utils.issueJWT(user);
    console.log(`User ${username} authenticated from ${user.familyId}`);

    return res.status(200).json({
      success: true,
      token: tokenObject.token,
      expiresIn: tokenObject.expires,
      username: user.username,
      userrole: user.role,
      userfamily: user.familyId,
    });
  });
};


exports.family_events_endpoint = (req, res) => {
  console.log("family_events_endpoint body:", req.body);
  const familyId = req.body.familyId;
  console.log("Requested family:", familyId);

  db.getAllEvents().then((list) => {
    const familyEvents = list.filter(event => event.familyId === familyId);
    res.json(familyEvents);
  });
};

exports.new_event_entry = (req, res) => {
  userDAO.getAllUsersInFamily(req.family).then((users) => {
    const participantList = users.map(user => user.user);
    res.render('newEvent', {
      'title': 'Family Events',
      'user': req.user,
      'users': participantList
    });
  });
};
exports.post_new_event = (req, res) => {
  if (req.body.userrole != "administrator") {
    res.status(400).json({ msg: "Events must be associated with an administrator." });
    return;
  }

  // 🔹 Normalise participants -> always an array
  const participants = Array.isArray(req.body.participants)
    ? req.body.participants
    : [];

  db.addEvent(
    req.body.event,
    req.body.date,
    req.body.startTime,
    req.body.endTime,
    req.body.location,
    req.body.requiredItems,
    req.body.username,
    req.body.userfamily,
    participants                 // 🔹 NEW argument
  );

  res.json({ success: true, msg: "event added" });
};


/* ===== EVENT EDIT / UPDATE / DELETE ===== */

exports.show_edit_event = (req, res) => {
  const eventId = req.params.id;
  const currentUser = req.user;
  const currentUserFamily = req.family;
  let familyMembers = [];

  userDAO.getAllUsersInFamily(currentUserFamily).then(
    (users) => {
      familyMembers = users.map(user => user.user);
    });

  userDAO.lookup(currentUser, currentUserFamily, (err, user) => {
    if (err || !user) return res.status(403).send('Error');
    db.getEventById(eventId).then((event) => {
      if (!event) {
        res.status(404).send('Event not found');
        return;
      }
      if (event.organiser !== currentUser) {
        return res.status(403).send('Forbidden');
      }
      res.json(event);
    })
      .catch((err) => {
        res.status(500).json({ success: false, error: err });
      });
  });
};

// JSON API for React SPA: update event
exports.update_event = (req, res) => {
  const eventId = req.params.id;
  const currentUser = req.body.username;
  const currentFamily = req.body.userfamily;

  console.log('UPDATE /update-event', { eventId, currentUser, currentFamily });

  // 1. Check user exists in that family
  userDAO.lookup(currentUser, currentFamily, (err, user) => {
    if (err || !user) {
      console.log('❌ update: user not found or error');
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // 2. Load the event
    db.getEventById(eventId)
      .then((event) => {
        if (!event) {
          console.log('❌ update: event not found');
          return res.status(404).json({ success: false, message: 'Event not found' });
        }

        // 3. Only organiser or admin can update
        if (event.organiser !== currentUser && user.role !== 'administrator') {
          console.log('❌ update: user not organiser or admin', {
            organiser: event.organiser,
            currentUser,
            role: user.role,
          });
          return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        // 4. Build updated data (fallback to existing values if field not sent)
        const updateData = {
          event: req.body.event ?? event.event,
          date: req.body.date ?? event.date,
          startTime: req.body.startTime ?? event.startTime,
          endTime: req.body.endTime ?? event.endTime,
          location: req.body.location ?? event.location,
          requiredItems: req.body.requiredItems ?? event.requiredItems,
          organiser: event.organiser,   // don’t change organiser here
          familyId: event.familyId,     // keep family the same
          participants: req.body.participants ?? event.participants,
        };

        // 5. Save update
        return db.updateEvent(eventId, updateData)
          .then((numUpdated) => {
            if (!numUpdated) {
              console.log('❌ update: no docs updated');
              return res.status(404).json({
                success: false,
                message: 'Event not updated',
              });
            }

            console.log('✅ event updated:', eventId);
            return res.json({
              success: true,
              message: 'Event updated',
              event: { ...event, ...updateData, _id: eventId },
            });
          });
      })
      .catch((err) => {
        console.error('❌ error updating event:', err);
        return res.status(500).json({
          success: false,
          message: 'Server error',
        });
      });
  });
};

exports.delete_event = (req, res) => {
    const eventId = req.params.id;
    const currentUser = req.body.username;
    const currentFamily = req.body.userfamily;

    console.log('DELETE /delete-event', { eventId, currentUser, currentFamily });

    userDAO.lookup(currentUser, currentFamily, (err, user) => {
        if (err || !user) {
            console.log('❌ userDAO.lookup failed or no user');
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        db.getEventById(eventId)
            .then((event) => {
                if (!event) {
                    console.log('❌ Event not found:', eventId);
                    return res.status(404).json({ success: false, message: 'Event not found' });
                }

                // ✅ allow organiser OR administrator to delete
                if (event.organiser !== currentUser && user.role !== 'administrator') {
                    console.log('❌ User is not organiser or admin:', {
                        organiser: event.organiser,
                        currentUser,
                        role: user.role,
                    });
                    return res.status(403).json({ success: false, message: 'Forbidden' });
                }

                db.deleteEvent(eventId)
                    .then((numDeleted) => {
                        if (numDeleted === 0) {
                            console.log('❌ deleteEvent deleted 0 docs');
                            return res
                                .status(404)
                                .json({ success: false, message: 'Event not found' });
                        }

                        console.log('✅ Event deleted:', { eventId, numDeleted });
                        return res.status(200).json({
                            success: true,
                            deleted: numDeleted,
                            id: eventId,
                        });
                    })
                    .catch((err) => {
                        console.log('Error deleting event:', err);
                        return res.status(500).json({
                            success: false,
                            message: 'Error deleting event',
                        });
                    });
            })
            .catch((err) => {
                console.log('Error fetching event for delete:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Error retrieving event',
                });
            });
    });
};

/* ============================================================
   USER MANAGEMENT (JSON API FOR REACT "MANAGE USERS" PAGE)
   ============================================================ */

// POST /add-family-member
exports.api_add_family_member = (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  const role = req.body.role || 'member';
  const family = req.body.familyId || 'family_1'; // default if not provided

  if (!username || !password) {
    return res
      .status(400)
      .json({ success: false, message: 'Username and password required' });
  }

  // Check if already exists in that family
  userDAO.db.findOne({ username: username, familyId: family }, (err, existingUser) => {
    if (err) {
      console.error('Error checking existing user:', err);
      return res
        .status(500)
        .json({ success: false, message: 'Server error checking user' });
    }

    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, message: `User ${username} already exists in this family` });
    }

    const saltHash = utils.genPassword(password);
    const newUser = {
      username,
      hash: saltHash.hash,
      salt: saltHash.salt,
      role,
      familyId: family,
      createdAt: new Date().toISOString(),
    };

    userDAO.db.insert(newUser, (err, createdDoc) => {
      if (err) {
        console.error('Error inserting new family member:', err);
        return res
          .status(500)
          .json({ success: false, message: 'Error creating user' });
      }

      return res.json({
        success: true,
        user: createdDoc,
      });
    });
  });
};

// PUT /users/:id
exports.api_update_user = (req, res) => {
  const userId = req.params.id;
  const { username, role, familyId, password } = req.body;

  if (!userId) {
    return res.status(400).json({ success: false, message: 'User id required' });
  }

  const updateData = {};
  if (username !== undefined) updateData.username = username;
  if (role !== undefined) updateData.role = role;
  if (familyId !== undefined) updateData.familyId = familyId;

  // 🔐 If password provided, regenerate hash + salt
  if (password && password.trim().length > 0) {
    const saltHash = utils.genPassword(password.trim());
    updateData.hash = saltHash.hash;
    updateData.salt = saltHash.salt;
  }

  userDAO.db.update({ _id: userId }, { $set: updateData }, {}, (err, numUpdated) => {
    if (err) {
      console.error('Error updating user:', err);
      return res
        .status(500)
        .json({ success: false, message: 'Error updating user' });
    }

    if (numUpdated === 0) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }

    // Fetch updated user to return to client
    userDAO.db.findOne({ _id: userId }, (err2, updatedUser) => {
      if (err2 || !updatedUser) {
        return res.json({
          success: true,
          updated: numUpdated,
          id: userId,
        });
      }

      // Don’t send hash/salt back to frontend
      const { hash, salt, ...safeUser } = updatedUser;

      return res.json({
        success: true,
        updated: numUpdated,
        user: safeUser,
      });
    });
  });
};


// DELETE /users/:id
exports.api_delete_user = (req, res) => {
  const userId = req.params.id;
  console.log('DELETE /users/:id', { userId });

  userDAO.db.remove({ _id: userId }, {}, (err, numRemoved) => {
    if (err) {
      console.error('Error deleting user:', err);
      return res
        .status(500)
        .json({ success: false, message: 'Error deleting user' });
    }

    if (numRemoved === 0) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }

    console.log(`✅ User ${userId} deleted, ${numRemoved} docs removed`);
    return res.json({
      success: true,
      deleted: numRemoved,
      id: userId,
    });
  });
};
