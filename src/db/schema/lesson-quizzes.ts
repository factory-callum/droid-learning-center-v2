import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { lessons } from "./lessons";

export const lessonQuizzes = sqliteTable("lesson_quizzes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lessonId: integer("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  options: text("options").notNull(),
  correctIndex: integer("correct_index").notNull(),
  explanation: text("explanation").notNull().default(""),
  order: integer("order").notNull(),
});
