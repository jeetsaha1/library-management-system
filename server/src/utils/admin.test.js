import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import "../config/env.js";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

const baseUrl = "http://localhost:5000/api";
const suffix = `${Date.now()}-${process.pid}`;
const testUsers = [];

async function request(path, { token, ...options } = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  return fetch(`${baseUrl}${path}`, { ...options, headers });
}

async function runTests() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be configured to run admin API tests.");
  }

  await connectDB();

  try {
    const [admin, member, librarian] = await User.create([
      {
        name: "Admin API Test",
        email: `admin.api.${suffix}@example.com`,
        password: "temporary-test-password",
        role: "admin",
      },
      {
        name: "Member API Test",
        email: `member.api.${suffix}@example.com`,
        password: "temporary-test-password",
        role: "member",
      },
      {
        name: "Librarian API Test",
        email: `librarian.api.${suffix}@example.com`,
        password: "temporary-test-password",
        role: "librarian",
      },
    ]);
    testUsers.push(admin._id, member._id, librarian._id);

    const secret = process.env.JWT_SECRET;
    const adminToken = jwt.sign(
      { id: admin._id.toString(), role: "admin" },
      secret
    );
    const memberToken = jwt.sign(
      { id: member._id.toString(), role: "member" },
      secret
    );
    const librarianToken = jwt.sign(
      { id: librarian._id.toString(), role: "librarian" },
      secret
    );

    const unauthenticated = await request("/users/admins");
    assert.equal(unauthenticated.status, 401);

    const memberList = await request("/users/admins", { token: memberToken });
    assert.equal(memberList.status, 403);

    const librarianCreate = await request("/users/admins", {
      method: "POST",
      token: librarianToken,
      body: JSON.stringify({
        name: "Unauthorized Admin",
        email: `unauthorized.${suffix}@example.com`,
        password: "a-secure-test-password",
      }),
    });
    assert.equal(librarianCreate.status, 403);

    const weakPassword = await request("/users/admins", {
      method: "POST",
      token: adminToken,
      body: JSON.stringify({
        name: "Weak Password",
        email: `weak.password.${suffix}@example.com`,
        password: "short",
      }),
    });
    assert.equal(weakPassword.status, 400);

    const createResponse = await request("/users/admins", {
      method: "POST",
      token: adminToken,
      body: JSON.stringify({
        name: "New Admin",
        email: `new.admin.${suffix}@example.com`,
        password: "a-secure-test-password",
      }),
    });
    assert.equal(createResponse.status, 201);
    const created = await createResponse.json();
    assert.equal(created.admin.role, "admin");
    assert.equal(created.admin.email, `new.admin.${suffix}@example.com`);
    testUsers.push(created.admin.id);

    const duplicate = await request("/users/admins", {
      method: "POST",
      token: adminToken,
      body: JSON.stringify({
        name: "Duplicate Admin",
        email: `new.admin.${suffix}@example.com`,
        password: "another-secure-test-password",
      }),
    });
    assert.equal(duplicate.status, 409);

    const adminList = await request("/users/admins", { token: adminToken });
    assert.equal(adminList.status, 200);
    const list = await adminList.json();
    assert.ok(list.admins.some((item) => item.id === created.admin.id));

    console.log("Admin account API tests passed.");
  } finally {
    await User.deleteMany({ _id: { $in: testUsers } });
    await mongoose.disconnect();
  }
}

runTests().catch((error) => {
  console.error("Admin API test failed:", error.message);
  process.exitCode = 1;
});
