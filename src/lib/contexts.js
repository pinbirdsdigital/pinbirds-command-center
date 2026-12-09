import { createContext } from "react";

// The signed-in team member and the sign-out action.
export const SessionContext = createContext({ profile: null, signOut: () => {} });

// Whether a section is the one on screen, and any record picked in the top search.
export const SectionContext = createContext({ active: true, target: null });
