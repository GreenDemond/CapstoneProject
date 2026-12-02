// Entry point (design/review-plan-2026-11-17.md, step 12). Each screen lives in its own file under
// js/screens/; this file only starts them. Pure logic lives in js/logic/.
import { initHome, refreshHome, getChosenKind, getClassLabel, getAssignmentText, afterWorkClosed, openStepsFromChat } from "./screens/home.js";
import { initWork } from "./screens/work.js";
import { initIntake } from "./screens/intake.js";
import { initProfile } from "./screens/profile.js";
import { initLooking } from "./screens/looking.js";
import { initCalendar } from "./screens/calendar.js";
import { initMe } from "./screens/me.js";
import { initChat } from "./screens/chat.js";
import { initLookup } from "./screens/lookup.js";
import { initTabs } from "./screens/tabs.js";
import { addMic } from "./voice.js";

addMic(document.getElementById("assignment-text"));
initWork({ onClose: afterWorkClosed, getChosenKind, getClassLabel, getAssignmentText });
initIntake();
initProfile();
initLooking({ onDataChanged: refreshHome });
initHome();
initCalendar({ onThoughtsChanged: refreshHome });
initChat({ getChosenKind, useSteps: openStepsFromChat });
refreshHome();
initMe();
initLookup();
initTabs();
// Tells js/boot.js that every screen started (design/load-guard.md).
document.documentElement.setAttribute("data-app-started", "yes");
