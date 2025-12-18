import { test, expect } from "../../../fixtures/admin-center-api.fixture";

test.describe("Admin Center - Teams API", { tag: ["@admin-api", "@admin-teams"] }, () => {
  const organizationId = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";

  test("IXHS: 4099should fetch list of teams with members", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: ["67c69473c87b6e3c9cc55666"],
      includeMembers: true,
    });

    expect(response.status).toBe(200);
    expect(response.data).toHaveProperty("teams");
    expect(Array.isArray(response.data.teams)).toBe(true);

    // Optional: validate schema
    teamsClient.validateTeamsSchema(response.data);
  });

  test("IXHS- 4099: 4095should return 2 teams when 2 team IDs are provided", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: ["67c69473c87b6e3c9cc55666", "67cabda63b03514c363909f4"],
      includeMembers: true,
    });

    expect(response.status).toBe(200);
    expect(response.data.teams.length).toBe(2);
  });

  test("IXHS-4199: should return all teams when teamIds is empty", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: [],
    });

    expect(response.status).toBe(200);
    expect(response.data.teams.length).toBeGreaterThan(1);
  });

  test("IXHS-4101 IXHS 4097: should return 400 if if team id has bad format ", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: ["hello"],
    });
    expect(response.status).toBe(400);
  });

  test("IXHS- 4196: should exclude members when includeMembers is false", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: ["67c69473c87b6e3c9cc55666"],
      includeMembers: false,
    });

    expect(response.status).toBe(200);
    const team = response.data.teams[0];
    expect(team).not.toHaveProperty("members");
  });

  test("IXHS-4197: should include members with pagination and top-level metadata", async ({ teamsClient }) => {
    const response = await teamsClient.getTeams({
      organizationId,
      teamIds: ["6874d89d4817fdbe18536802"],
      includeMembers: true,
    });

    expect(response.status).toBe(200);

    const team = response.data.teams[0];

    // Validate members
    expect(team.members.length).toBeGreaterThan(0);
    team.members.forEach((member) => {
      expect(member).toHaveProperty("userId");
      expect(member).toHaveProperty("userEmail");
      expect(member).toHaveProperty("userName");
      expect(member).toHaveProperty("userUsername");
      expect(member).toHaveProperty("role"); // may be null
      expect(member).toHaveProperty("b2cId");
      expect(member).toHaveProperty("createdAt");
    });

    // Validate members pagination
    const pagination = team.membersPagination;
    expect(pagination).toHaveProperty("totalMembers");
    expect(pagination).toHaveProperty("currentPage");
    expect(pagination).toHaveProperty("pageSize");
    expect(pagination).toHaveProperty("totalPages");
    expect(pagination).toHaveProperty("hasNextPage");
    expect(pagination).toHaveProperty("hasPreviousPage");
    expect(pagination.totalPages).toBeGreaterThanOrEqual(1);
    expect(pagination.currentPage).toBeGreaterThanOrEqual(1);
    expect(pagination.currentPage).toBeLessThanOrEqual(pagination.totalPages);
    expect(team.members.length).toBeLessThanOrEqual(pagination.pageSize);
    expect(pagination.hasNextPage).toBe(pagination.currentPage < pagination.totalPages);
    expect(pagination.hasPreviousPage).toBe(pagination.currentPage > 1);

    // Validate top-level metadata
    expect(response.data).toHaveProperty("totalTeams", 1);
    expect(response.data).toHaveProperty("timestamp");
    expect(response.data).toHaveProperty("includedInactiveTeams", false);
  });

  test("IXHS- 4100: should return 405 if performing GET operation", async ({ teamsClient }) => {
    const response = await teamsClient.getTeamsUsingGet({
      organizationId,
      teamIds: ["67c69473c87b6e3c9cc55666"],
      includeMembers: false,
    });

    expect(response.status).toBe(405);
  });
});
