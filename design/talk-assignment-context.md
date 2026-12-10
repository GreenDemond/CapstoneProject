# Talk knows the assignment (step E of the prompt-port job)

Status: built 2026-12-02. Cause it fixes: Talk never had the assignment text ("the text wasn't being passed through"); see `design/prompt-comparison.md`. The iPhone's Talk does not send it either; this goes beyond the iPhone on purpose, and needs the parent's okay (draft T8 row in `DECISIONS.md`, step G).

## What the student sees and does
1. They paste an assignment and start their steps as usual. The pasted text (up to 1,500 characters) is now kept on the device with the saved steps.
2. In Talk, a line **Talking about your assignment** with a **Clear** button shows, as **Talking about this step** does. The privacy line under the title adds: "Your assignment text is sent along with your messages."
3. While the line shows, each message carries the assignment (one quoted, information-only line), the Class if typed, and the kind of work by its label.
4. **Clear** stops sending it for this chat. The chat and what was typed stay. Nothing is deleted.
5. With no saved assignment (own steps typed with nothing pasted, or the work finished), nothing extra is sent and the line does not show.

## Decisions
- **Where it is kept:** inside the saved steps (`work.assignment`), so it follows the steps: "Save a copy" and "Load a copy" carry it as a plain part of the saved steps, "Delete everything" removes it, and finishing the work removes it with the steps. Damaged text is dropped and the steps still load (`js/logic/work.js`, `js/storage.js`).
- **Cut:** to about 1,500 characters when saved. The Suggest request still uses the full pasted text (up to 6,000), because that call needs all of it.
- **Which chats get it:** a brand new chat, New chat, a chat opened from Stuck, and today's chat when Talk is opened again. **Not** a chat opened from My chats or "Carry on" (it may be about other work). Same idea as the step line.
- **New chat keeps the offer:** yes. The assignment is the current work, and the line is always visible with a Clear button, so the student can see and stop it. Clear lasts for that chat only (in memory), and leaving Talk and returning to today's chat offers it again.
- **Class:** sent only together with the assignment line, so Clear stops both.
- **Placement:** after the rules and the kind, before the step line and the preferences block. Cleaned so it cannot close its quotes or imitate "End of the student's preferences".

## Research link
Design judgment, to be tested. Context makes hints fit the student's real task (`ios/research/08-phone-ai.md` section 1 is the iPhone's note on using what the student told the model).

## What is stored
New: the assignment text (at most 1,500 characters) with the saved steps, on the device only (T3 through `js/storage.js`).

## What leaves the device
New, draft T8 row: the saved assignment text and Class, in each Talk message, only while the line shows. Always visible, always clearable. Nothing else new.

## Distracted, stuck, away
A refresh keeps the saved text; the line comes back with today's chat. After a week away the same steps are still there with their assignment. Finishing the steps removes it.

## New student-visible wording (for the parent's okay)
| Where | Words |
|---|---|
| Talk, line above the kind buttons | "Talking about your assignment" |
| Its button | "Clear" (screen readers: "Clear: stop talking about my assignment") |
| Talk privacy line, added sentence | "Your assignment text is sent along with your messages." |
| Talk, a reply that looks like finished work | "I can give hints, not the finished answer. What have you tried so far?" |
| Paste screen, AI steps not usable | "The AI's suggestions weren't steps you can do, so I left them out. Here are the starter steps instead." |

## Tests
`tests/logic/talk-assignment.test.js` (exact system message with and without the assignment, hostile text, cut, save/load/backup/delete), `tests/browser/prompt-port.spec.js` (Talk request contains the assignment; Clear stops it; no saved assignment sends nothing extra; New chat offers it again).
