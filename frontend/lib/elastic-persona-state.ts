/** Shared lightweight UI labels. Keep the model factory out of the template's initial bundle. */
export const personaExpressions = ["Neutral", "Happy", "Surprised", "Annoyed", "Sleepy", "Playful"] as const;
export type PersonaExpression = typeof personaExpressions[number];
