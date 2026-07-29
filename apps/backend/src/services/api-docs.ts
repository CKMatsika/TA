import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { Router } from "express";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Teacher Assistant API",
      version: "0.1.0",
      description: "AI-powered teaching assistant platform — backend API",
    },
    servers: [
      { url: "/api/v1", description: "API v1" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: { type: "string" },
          },
        },
        HealthCheck: {
          type: "object",
          properties: {
            status: { type: "string", enum: ["pass", "warn", "fail"] },
            version: { type: "string" },
            timestamp: { type: "string", format: "date-time" },
            checks: { type: "object" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Auth", description: "Authentication & registration" },
      { name: "Classes", description: "Class management" },
      { name: "Notebooks", description: "Note-taking & notebooks" },
      { name: "Lessons", description: "Lesson plans & content" },
      { name: "AI", description: "AI teaching assistant" },
      { name: "Curriculum", description: "Curriculum mapping" },
      { name: "Source Library", description: "Document & resource library" },
      { name: "Uploads", description: "File uploads" },
      { name: "Flashcards", description: "Flashcard decks" },
      { name: "Quizzes", description: "Quiz management" },
      { name: "Mindmaps", description: "Mind map generation" },
      { name: "Audio/Video", description: "Media processing" },
      { name: "Generation Jobs", description: "Async generation jobs" },
      { name: "Prompt Templates", description: "Prompt template management" },
      { name: "Review Queue", description: "Content review workflow" },
      { name: "Student Progress", description: "Student performance tracking" },
      { name: "Parent", description: "Parent portal" },
      { name: "Learning", description: "Learning paths" },
      { name: "Gamification", description: "Gamification & rewards" },
      { name: "Student Chat", description: "Student chat & tutoring" },
      { name: "Competitions", description: "Student competitions" },
      { name: "Notifications", description: "Push/in-app notifications" },
      { name: "Health", description: "Health check endpoints" },
      { name: "Learning Intelligence", description: "Event tracking, mastery, recommendations, risk signals, interventions, insights, reports & admin analytics" },
    ],
  },
  apis: ["./src/routes/**/*.ts", "./src/app.ts"],
};

const spec = swaggerJsdoc(options);

export const apiDocsRouter = Router();
apiDocsRouter.use("/", swaggerUi.serve, swaggerUi.setup(spec, {
  customSiteTitle: "Teacher Assistant API Docs",
  customfavIcon: "/favicon.ico",
}));

export { spec };
