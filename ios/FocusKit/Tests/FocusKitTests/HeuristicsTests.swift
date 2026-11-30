import Foundation
import Testing

@testable import FocusKit

/// HEUR1: suggestions from the pasted text, no AI.
@Suite struct HeuristicsTests {
  struct Case: Decodable {
    struct Chunks: Decodable {
      let count: Int
      let steps: [String]
    }
    let name: String
    let text: String
    let kind: String?
    let requirements: [String]
    let chunks: Chunks?
  }

  let cases: [Case]

  init() throws {
    cases = try JSONDecoder().decode([Case].self, from: Data(assignmentFixtureJSON.utf8))
  }

  @Test func theFixtureCasesGiveTheExpectedKindAndRequirementLines() {
    #expect(cases.count == 22)
    for item in cases {
      #expect(Heuristics.suggestKind(item.text) == item.kind, "kind: \(item.name)")
      #expect(Heuristics.findRequirements(item.text) == item.requirements, "lines: \(item.name)")
    }
  }

  @Test func theFixtureChunkCasesGiveTheExpectedSteps() {
    for item in cases {
      guard let want = item.chunks else { continue }
      #expect(
        Heuristics.chunkQuestionSteps(item.text, stepCount: want.count) == want.steps,
        "chunks: \(item.name)")
    }
    // A case with no chunks in the fixture gives none.
    for item in cases where item.chunks == nil {
      #expect(Heuristics.chunkQuestionSteps(item.text) == nil, "no chunks: \(item.name)")
    }
  }

  // MARK: Fail closed and never invent

  @Test func everyRequirementLineIsAnExactPieceOfTheTextByBytes() {
    for item in cases {
      for line in Heuristics.findRequirements(item.text) {
        #expect(
          Array(item.text.utf8).indexOf(Array(line.utf8)) != nil, "\(item.name): \(line)")
      }
    }
  }

  @Test func oddInputsNeverCrashAndGiveNothing() {
    let odd = [
      "", "   \n\n  ", "🙂🙂🙂", String(repeating: "a", count: 100_000),
      String(repeating: "\u{0007}", count: 50), "Read\u{00A0}chapter\u{00A0}3",
      "questions \u{0663}-\u{0665}", "questions 99999999999999999999-5",
      "Essay\r\nInclude a thesis.\r\nUse 3 sources.",
    ]
    for text in odd {
      _ = Heuristics.suggestKind(text)
      _ = Heuristics.findRequirements(text)
      _ = Heuristics.chunkQuestionSteps(text)
    }
    #expect(Heuristics.chunkQuestionSteps("questions \u{0663}-\u{0665}") == nil)
    #expect(Heuristics.chunkQuestionSteps("questions 99999999999999999999-5") == nil)
    #expect(
      Heuristics.findRequirements("Essay\r\nInclude a thesis.\r\nUse 3 sources.")
        == ["Include a thesis.", "Use 3 sources."])
  }

  @Test func hugeNumbersAreRefusedInsteadOfOverflowing() {
    #expect(Heuristics.chunkQuestionSteps("questions 0-9223372036854775807") == nil)
    #expect(
      Heuristics.chunkQuestionSteps("questions 9223372036854775800-9223372036854775807") == nil)
    #expect(Heuristics.chunkQuestionSteps("problems 1-100001") == nil)
    #expect(Heuristics.chunkQuestionSteps("problems 99999-100000", stepCount: 2)?.count == 2)
  }

  @Test func theWordInAChunkStepIsAlwaysOneOfOurOwn() {
    let words = ["question", "problem", "exercise", "number", "item"]
    for word in words {
      let steps = Heuristics.chunkQuestionSteps("Do \(word)s 1-4", stepCount: 2) ?? []
      #expect(steps == ["Do \(word)s 1 to 2", "Do \(word)s 3 to 4"])
    }
  }

  @Test func requirementLinesAreByteSlicesOfMessyText() {
    let messy = [
      "Write an essay.\r\nInclude a thesis \u{1F642} and use at least 3 sources.",
      "Caf\u{00E9} report:\u{00A0}You must include 2 quotes.\nDue Friday.",
      "1. Cite your sources\n2. At most 500 words",
    ]
    for text in messy {
      for line in Heuristics.findRequirements(text) {
        #expect(Array(text.utf8).indexOf(Array(line.utf8)) != nil, "\(line)")
      }
    }
  }

  @Test func anApostropheDoesNotHideAKindWord() {
    #expect(Heuristics.suggestKind("Fix the essay's thesis") == "essay")
  }

  @Test func chunkCountsStayWithinTheStepCountAndTheRange() {
    #expect(Heuristics.chunkQuestionSteps("do problems 1-10", stepCount: 3)?.count == 3)
    #expect(
      Heuristics.chunkQuestionSteps("do problems 1-2", stepCount: 5) == [
        "Do problem 1", "Do problem 2",
      ])
    #expect(Heuristics.chunkQuestionSteps("do problems 1-10", stepCount: 0)?.count == 5)
    #expect(Heuristics.chunkQuestionSteps("do problems 5-5") == nil)
    #expect(Heuristics.chunkQuestionSteps("do problems 1-500") == nil)
    #expect(Heuristics.chunkQuestionSteps("do the odd problems 1-10") == nil)
  }

  @Test func theLimitsHold() {
    let many = (1...20).map { "Include item \($0) in your work." }.joined(separator: "\n")
    #expect(Heuristics.findRequirements(many).count == Heuristics.maxRequirements)
    let long = "Include " + String(repeating: "x", count: 300)
    #expect(Heuristics.findRequirements(long).isEmpty)
  }

  @Test func pathologicalInputsAreFast() {
    let inputs = [
      String(repeating: "read ", count: 1_200),
      String(repeating: "1. ", count: 2_000),
      String(repeating: "Include a ", count: 600),
      String(repeating: "questions 1-", count: 500),
      String(repeating: "a. ", count: 2_000),
    ]
    let start = Date()
    for text in inputs {
      _ = Heuristics.suggestKind(text)
      _ = Heuristics.findRequirements(text)
      _ = Heuristics.chunkQuestionSteps(text)
    }
    #expect(Date().timeIntervalSince(start) < 3)
  }

  // MARK: Starter steps with chunks

  @Test func chunksJoinTheStarterStepsOnlyWhenTheTextHasNoListOfItsOwn() throws {
    let content = try loadContent()
    let plain = StarterSteps.steps(
      for: "problem-set", pastedText: "Do problems 1-10", in: content, chunkCount: 5)
    #expect(
      plain.prefix(5) == [
        "Do problems 1 to 2", "Do problems 3 to 4", "Do problems 5 to 6", "Do problems 7 to 8",
        "Do problems 9 to 10",
      ])
    let listed = StarterSteps.steps(
      for: "problem-set", pastedText: "1. Read it\n2. Do problems 1-10", in: content, chunkCount: 5)
    #expect(listed.prefix(2) == ["Read it", "Do problems 1-10"])
    #expect(!listed.contains("Do problems 1 to 2"))
    // Without a count nothing changes from before.
    let before = StarterSteps.steps(for: "problem-set", pastedText: "Do problems 1-10", in: content)
    #expect(!before.contains("Do problems 1 to 2"))
  }
}

extension Array where Element == UInt8 {
  fileprivate func indexOf(_ needle: [UInt8]) -> Int? {
    guard !needle.isEmpty, needle.count <= count else { return needle.isEmpty ? 0 : nil }
    for start in 0...(count - needle.count)
    where Array(self[start..<start + needle.count]) == needle {
      return start
    }
    return nil
  }
}

@MainActor
@Suite struct HeuristicsPlannerTests {
  let content: Content
  let store: MemoryStore

  init() throws {
    content = try loadContent()
    store = MemoryStore(limits: content.limits)
  }

  private func planner() -> PlannerModel {
    PlannerModel(content: content, store: store, clock: FakeClock())
  }

  @Test func lookedLikeShowsOnlyForAClearKindWhileTheKindIsStillOther() {
    let p = planner()
    #expect(p.lookedLikeKindId == nil)
    p.setText("Write a five paragraph essay about courage. Include a thesis.")
    #expect(p.lookedLikeKindId == "essay")
    #expect(p.lookedLikeLabel == "Essay")
    p.setText("hello there")
    #expect(p.lookedLikeKindId == nil)
  }

  @Test func usingItPicksTheKindAndPickingAnyKindHidesTheLine() {
    let p = planner()
    p.setText("Write a five paragraph essay about courage.")
    p.useLookedLikeKind()
    #expect(p.draft.kindId == "essay")
    #expect(p.lookedLikeKindId == nil)
    let q = planner()
    q.setText("Write a five paragraph essay about courage.")
    q.setKind("other")
    #expect(q.draft.kindId == "other")
    #expect(q.lookedLikeKindId == nil)
  }

  @Test func startingClearsThePickSoTheNextAssignmentCanShowTheLine() throws {
    let p = planner()
    var started = false
    p.onStart = { _ in started = true }
    p.setText("Write a five paragraph essay about courage.")
    p.setKind("essay")
    p.setKind("other")
    #expect(p.lookedLikeKindId == nil)
    p.beginSaying()
    p.addSaid("Read the prompt")
    p.thatsAll()
    #expect(p.start())
    #expect(started)
    p.setText("Write a five paragraph essay about the sea.")
    #expect(p.lookedLikeKindId == "essay")
  }

  @Test func nothingIsPickedForTheStudentAndTheLineNeverShowsOnOtherScreens() {
    let p = planner()
    p.setText("Write a five paragraph essay about courage.")
    #expect(p.draft.kindId == "other")
    p.beginSaying()
    #expect(p.lookedLikeKindId == nil)
  }

  @Test func requirementLinesAreCopiedFromTheTextAndRecomputedWhenItChanges() {
    let p = planner()
    #expect(p.requirementLines.isEmpty)
    p.setText("Write an essay. Include a thesis. Use at least 3 sources.")
    #expect(p.requirementLines == ["Include a thesis.", "Use at least 3 sources."])
    p.setText("Just read it.")
    #expect(p.requirementLines.isEmpty)
  }

  @Test func suggestedStepsCarryChunksForOneClearRange() {
    let p = planner()
    p.setText("Math worksheet: do problems 1-10. Show your work for each one.")
    p.setKind("problem-set")
    p.setStepCount(5)
    p.makeSuggested()
    #expect(
      p.draft.steps.map(\.text) == [
        "Do problems 1 to 2", "Do problems 3 to 4", "Do problems 5 to 6", "Do problems 7 to 8",
        "Do problems 9 to 10",
      ])
  }

  @Test func nothingIsStoredByTheSuggestions() throws {
    let p = planner()
    p.setText("Write an essay. Include a thesis.")
    _ = p.lookedLikeKindId
    _ = p.requirementLines
    let saved = store.fileNames.compactMap { store.rawRead($0) }
      .map { String(decoding: $0, as: UTF8.self) }.joined()
    #expect(!saved.contains("Looks like"))
    #expect(!saved.contains("requirementLines"))
  }
}
