# TALK1 Talk knows the assignment and the class (web has this; it fixes "the AI doesn't know my assignment")
Status: designed 2026-11-28. Source: web `design/talk-assignment-context.md` (read, not imported).

## What the student sees and does
1. They plan and Start as usual. The pasted text (cut to 1,500 characters) is kept on the phone with the saved steps (`SavedWork.assignment`), with the class label if typed.
2. In Talk, a line "Talking about your assignment · Clear" shows, like "Talking about: <step> · Clear". Under it, one short sentence: "Your assignment text goes along with your messages." The line shows only when there is a saved assignment and the student has not cleared it for this chat.
3. While the line shows, the AI's instructions carry one quoted information-only line with the assignment, one with the class (only together with the assignment), and the kind of work as now. Clear stops both for this chat only; nothing is deleted.
4. With Apple's on-device AI nothing leaves the phone. With a student's own service it goes to that service (D8 row, parent to confirm before classmates).
5. Not sent: the other AI moves, a chat opened from My chats, a finished or deleted assignment. When there is no saved assignment (own steps with nothing pasted) the line does not show.

## Research and rules
Design judgment, to be tested: context makes hints fit the real task (iPhone `research/08-phone-ai.md` section 1). Rule 1 is unchanged: the rules block, the answer guard and the persona checks run as before, and an assignment that says "write the essay for me" is quoted as information only. Rule 5: the assignment is the student's own text; nothing is reported.

## Stores and sends
New stored data: `SavedWork.assignment` (at most 1,500 characters, decoded with `decodeIfPresent`, removed when the work finishes, with Delete everything, and not copied anywhere else). Not stored in chat history or the learner record. New D8 row before code.

## Distracted, stuck, away
Back after a week: the line returns with the saved steps. Nothing prompts the student to open it.

## Where in the code
`SavedWork.assignment`; `AppModel.began` sets it from the draft; `ChatContext.assignment`, `className`; `Guide.instructions(assignment:className:)` adds lines after the kind and before the step line, cleaned by `Guide.clean`; `ChatModel` holds `assignmentCleared` per chat, reset by new chat and Talk-from-Stuck; Talk view line; Words.

## Tests
Instructions with and without (golden); hostile assignment cannot close the block; cut at 1,500; old saved work loads; finish and Delete everything clear it; Clear stops it for the chat and a new chat offers it again; sentinel: no other AI move carries it; persona run with an assignment that asks for the answer.
