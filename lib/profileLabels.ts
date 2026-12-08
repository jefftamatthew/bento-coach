import type { Activity, GoalPreset, Sex } from "./schema";

export const GOAL_LABEL: Record<GoalPreset, string> = {
  lose: "Lose weight",
  maintain: "Maintain",
  muscle: "Bulk up",
};

export const SEX_LABEL: Record<Sex, string> = {
  female: "Female",
  male: "Male",
};

export const ACTIVITY_LABEL: Record<Activity, string> = {
  sedentary: "Mostly sitting",
  light: "Lightly active",
  moderate: "Moderately active",
  active: "Very active",
};
