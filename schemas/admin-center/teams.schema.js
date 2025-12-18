export const teamsSchema = {
  type: "object",
  required: ["organizationId", "teams", "totalTeams", "timestamp", "includedInactiveTeams"],
  properties: {
    organizationId: { type: "string" },
    teams: {
      type: "array",
      items: {
        type: "object",
        required: [
          "teamId",
          "teamName",
          "organizationId",
          "isExternal",
          "isActive",
          "createdAt",
          "members",
          "membersPagination",
        ],
        properties: {
          teamId: { type: "string" },
          teamName: { type: "string" },
          organizationId: { type: "string" },
          isExternal: { type: "boolean" },
          isActive: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          members: {
            type: "array",
            items: {
              type: "object",
              required: ["userId", "userEmail", "userName", "userUsername", "role", "b2cId", "createdAt"],
              properties: {
                userId: { type: "string" },
                userEmail: { type: "string", format: "email" },
                userName: { type: "string" },
                userUsername: { type: "string" },
                role: { type: ["string", "null"] },
                b2cId: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
              },
            },
          },
          membersPagination: {
            type: "object",
            required: ["totalMembers", "currentPage", "pageSize", "totalPages", "hasNextPage", "hasPreviousPage"],
            properties: {
              totalMembers: { type: "integer" },
              currentPage: { type: "integer" },
              pageSize: { type: "integer" },
              totalPages: { type: "integer" },
              hasNextPage: { type: "boolean" },
              hasPreviousPage: { type: "boolean" },
            },
          },
        },
      },
    },
    totalTeams: { type: "integer" },
    timestamp: { type: "string", format: "date-time" },
    includedInactiveTeams: { type: "boolean" },
  },
};
