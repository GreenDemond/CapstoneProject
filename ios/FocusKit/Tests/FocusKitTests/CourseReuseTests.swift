import Foundation
import Testing

@testable import FocusKit

/// COURSE1: "Use my <class> steps from last time", with no AI.
@MainActor
@Suite struct CourseReuseTests {
  let content: Content
  let store: MemoryStore
  let clock = FakeClock()

  init() throws {
    content = try loadContent()
    store = MemoryStore(limits: content.limits)
  }

  private func app() -> AppModel {
    AppModel(content: content, store: store, clock: clock, services: .none)
  }

  private func finishedWork(course: String, steps: [String]) -> SavedWork {
    SavedWork(
      work: Work(texts: steps), kindId: "essay", savedOn: clock.now, course: course)
  }

  // MARK: Reading a course line

  @Test func aCourseLineGivesBackItsSteps() {
    #expect(
      CourseSteps.steps(from: "Essay: Read the prompt / Write one sentence / List three points")
        == ["Read the prompt", "Write one sentence", "List three points"])
  }

  @Test func aLineWithNoColonOrNoStepsGivesNothing() {
    #expect(CourseSteps.steps(from: "no separator here").isEmpty)
    #expect(CourseSteps.steps(from: "Essay: ").isEmpty)
    #expect(CourseSteps.steps(from: "").isEmpty)
  }

  @Test func aLineAtTheLimitDropsItsPossiblyCutLastStep() {
    let steps = (1...8).map { "Step number \($0) " + String(repeating: "x", count: 40) }
    let full = "Essay: " + steps.joined(separator: " / ")
    let cut = Text.cut(full, to: LearnerRecord.entryLength)
    #expect(cut.utf16.count == LearnerRecord.entryLength)
    let got = CourseSteps.steps(from: cut)
    #expect(got.count < 8)
    #expect(got.allSatisfy { steps.contains($0) })
  }

  @Test func aStepThatHeldASlashReadsAsTwoAndIsStillFromTheLine() {
    let got = CourseSteps.steps(from: "Essay: Read a / b chapter / Write")
    #expect(got == ["Read a", "b chapter", "Write"])
  }

  // MARK: Which class

  @Test func theClassIsMatchedWithoutCaseOrTrailingSpaces() {
    let a = app()
    a.writeCourseLine(finishedWork(course: "History", steps: ["Read it", "Plan it"]))
    #expect(CourseSteps.latest(forClass: " history ", in: a.learner) == ["Read it", "Plan it"])
    #expect(CourseSteps.latest(forClass: "Maths", in: a.learner).isEmpty)
    #expect(CourseSteps.latest(forClass: nil, in: a.learner).isEmpty)
    #expect(CourseSteps.latest(forClass: "   ", in: a.learner).isEmpty)
  }

  @Test func theNewestLineWinsAndADeletedLineIsGone() {
    let a = app()
    a.writeCourseLine(finishedWork(course: "History", steps: ["Old one"]))
    clock.advance(by: 3600)
    a.writeCourseLine(finishedWork(course: "History", steps: ["New one"]))
    #expect(CourseSteps.latest(forClass: "History", in: a.learner) == ["New one"])
    let ids = a.learner.entries.filter { $0.kind == .course }.map(\.id)
    for id in ids { a.deleteLearnerLine(id) }
    #expect(CourseSteps.latest(forClass: "History", in: a.learner).isEmpty)
  }

  // MARK: The button

  @Test func theStepsOpenInTheEditorLabelledAndCountedAsSuggested() {
    let a = app()
    a.writeCourseLine(finishedWork(course: "History", steps: ["Read it", "Plan it"]))
    a.planner.setText("Some assignment")
    a.planner.setCourse("history")
    #expect(a.planner.lastTimeSteps == ["Read it", "Plan it"])
    #expect(a.planner.useLastTimeSteps())
    #expect(a.planner.draft.stage == .editor)
    #expect(a.planner.draft.steps.map(\.text) == ["Read it", "Plan it"])
    #expect(a.planner.draft.fromAI == false)
    #expect(a.planner.draft.suggested)
    #expect(a.planner.draft.reusedFromClass == "history")
  }

  @Test func nothingHappensWithoutAClassALineOrOnTheWrongScreen() {
    let a = app()
    #expect(!a.planner.useLastTimeSteps())
    a.writeCourseLine(finishedWork(course: "History", steps: ["Read it"]))
    a.planner.setText("Some assignment")
    #expect(!a.planner.useLastTimeSteps())
    a.planner.setCourse("History")
    #expect(a.planner.useLastTimeSteps())
    // A second tap, now in the editor, does nothing.
    #expect(!a.planner.useLastTimeSteps())
    #expect(a.planner.draft.steps.count == 1)
  }

  @Test func theLabelSurvivesALaunchAndGoesWhenStepsAreMadeAnotherWay() throws {
    let a = app()
    a.writeCourseLine(finishedWork(course: "History", steps: ["Read it"]))
    a.planner.setText("Some assignment")
    a.planner.setCourse("History")
    a.planner.useLastTimeSteps()
    let b = AppModel(content: content, store: store, clock: clock, services: .none)
    #expect(b.planner.draft.reusedFromClass == "History")
    b.planner.beginSaying()
    #expect(b.planner.draft.reusedFromClass == nil)
  }

  @Test func oldDraftsLoadWithNoLabel() throws {
    let old =
      #"{"stage":"assignment","text":"x","kindId":"other","stepCount":5,"steps":[],"nextId":0,"nudgeDismissed":[],"truncated":false}"#
    let draft = try JSONDecoder().decode(Draft.self, from: Data(old.utf8))
    #expect(draft.reusedFromClass == nil)
    let bad =
      #"{"stage":"assignment","text":"x","kindId":"other","stepCount":5,"steps":[],"nextId":0,"nudgeDismissed":[],"truncated":false,"reusedFromClass":7}"#
    #expect(try JSONDecoder().decode(Draft.self, from: Data(bad.utf8)).reusedFromClass == nil)
  }
}
