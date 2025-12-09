// base URL — adjust if backend runs elsewhere
const BASE = 'http://localhost:3002';

async function postJSON(path, body = {}, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // not JSON, leave as null
  }

  if (!res.ok) {
    console.error('❌ postJSON error:', res.status, res.statusText, data);

    const msgFromServer =
      data && (data.message || data.msg);

    const msg = msgFromServer || `Server error: ${res.status}`;

    // return an object shaped like the rest of your code expects
    return {
      success: false,
      status: res.status,
      msg,
      message: msg,
      raw: data,
    };
  }

  // ok response – return parsed data or empty object
  return data ?? {};
}


async function getJSON(path, token = null) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { headers });
  return res.json();
}

async function putJSON(path, body = {}, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    console.error('❌ putJSON error:', res.status, res.statusText);
    return { success: false, msg: `Server error: ${res.status}` };
  }

  return res.json();
}

async function delJSON(path, token = null) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method: 'DELETE',
    headers,
  });

  if (!res.ok) {
    console.error('❌ delJSON error:', res.status, res.statusText);
    return { success: false, msg: `Server error: ${res.status}` };
  }

  return res.json();
}

/* ===== EVENTS & AUTH ===== */

export async function apiUpdateEvent(id, payload) {
  return postJSON(`/update-event/${id}`, payload);
}

export async function apiLogin(username, password) {
  return postJSON('/login', { username, password });
}

export async function apiRegister(username, password) {
  // Backend now creates a brand-new family for this user
  return postJSON('/register', { username, password })
}


export async function apiGetAllUsers() {
  return getJSON('/all-users');
}

export async function apiGetAllEvents() {
  return getJSON('/all-events');
}

// family events expects { familyId }
export async function apiGetFamilyEvents(familyId) {
  return postJSON('/get-family-events', { familyId });
}

// create new event - backend expects fields similar to controller
export async function apiPostNewEvent(eventPayload) {
  // payload should include: event, date, startTime, endTime, location, requiredItems, username, userfamily, userrole
  return postJSON('/new-event-entry', eventPayload);
}

// delete (POST /delete-event/:id) - backend expects body with username and userfamily (per controller)
export async function apiDeleteEvent(id, username, userfamily) {
  // since /delete-event/:id is a POST route, build URL and post body
  return postJSON(`/delete-event/${id}`, { username, userfamily });
}

/* ===== USER MANAGEMENT (ManageUsers.jsx) ===== */

export async function apiAddFamilyMember(userPayload) {
  // { username, password, role, familyId }
  return postJSON('/add-family-member', userPayload);
}

export async function apiUpdateUser(id, updatePayload) {
  return putJSON(`/users/${id}`, updatePayload);
}

export async function apiDeleteUser(id) {
  return delJSON(`/users/${id}`);
}

export default {
  apiLogin,
  apiRegister,
  apiGetAllUsers,
  apiGetAllEvents,
  apiGetFamilyEvents,
  apiPostNewEvent,
  apiDeleteEvent,
  apiUpdateEvent,
  apiAddFamilyMember,
  apiUpdateUser,
  apiDeleteUser,
};
