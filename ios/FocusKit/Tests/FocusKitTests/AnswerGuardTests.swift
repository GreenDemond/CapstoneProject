import Testing

@testable import FocusKit

@Suite struct AnswerGuardTests {
  private func paragraph(_ letter: Character, _ count: Int) -> String {
    String(repeating: String(letter), count: count)
  }

  private var essay: String {
    [paragraph("a", 200), paragraph("b", 200), paragraph("c", 200)].joined(separator: "\n\n")
  }

  @Test func theCapsGrowWithTheReplyLength() {
    #expect(AnswerGuard.cap(for: "short") == 700)
    #expect(AnswerGuard.cap(for: "medium") == 1200)
    #expect(AnswerGuard.cap(for: "long") == 2000)
    #expect(AnswerGuard.cap(for: "anything else") == 700)
  }

  @Test(arguments: [("short", 700), ("medium", 1200), ("long", 2000)])
  func aReplyOverTheCapLooksFinishedAndOneAtTheCapDoesNot(length: String, cap: Int) {
    #expect(!AnswerGuard.looksFinished(paragraph("x", cap), length: length))
    #expect(AnswerGuard.looksFinished(paragraph("x", cap + 1), length: length))
  }

  @Test func threeLongParagraphsWithNoQuestionLookLikeAFinishedEssay() {
    #expect(essay.utf16.count > 500)
    #expect(AnswerGuard.looksFinished(essay, length: "long"))
  }

  @Test func onlyTwoParagraphsIsNotTheEssayRule() {
    let reply = [paragraph("a", 300), paragraph("b", 300)].joined(separator: "\n\n")
    #expect(!AnswerGuard.looksFinished(reply, length: "long"))
  }

  @Test func threeParagraphsUnderFiveHundredCharactersIsNotTheEssayRule() {
    let reply = [paragraph("a", 100), paragraph("b", 100), paragraph("c", 100)]
      .joined(separator: "\n\n")
    #expect(reply.utf16.count < 500)
    #expect(!AnswerGuard.looksFinished(reply, length: "long"))
  }

  @Test func aQuestionMarkMeansItIsNotTheEssayRule() {
    #expect(!AnswerGuard.looksFinished(essay + " What do you think?", length: "long"))
  }

  @Test func blankParagraphsDoNotCountTowardsThree() {
    let reply = [paragraph("a", 300), "   ", paragraph("b", 300)].joined(separator: "\n\n")
    #expect(!AnswerGuard.looksFinished(reply, length: "long"))
  }

  // MARK: Hints that ask are not answers (Talk only; parity with the web app)

  private func talk(_ text: String, partial: Bool = false) -> Bool {
    AnswerGuard.looksFinished(text, length: "short", skippingQuestions: true, partial: partial)
  }

  @Test func aHintThatAsksWhatTheAnswerIsIsNotReplacedInTalk() {
    #expect(!talk("Do you know what the answer is?"))
    #expect(!talk("What do you think the answer is? Try the first part and tell me what you get."))
    #expect(!talk("In conclusion, what would you say your main point is?"))
  }

  @Test func theCoachingMovesStillReadEverySentence() {
    // The default does not skip questions: a move's line is held to the stricter rule.
    #expect(AnswerGuard.looksFinished("Do you know what the answer is?", length: "short"))
    #expect(AnswerGuard.looksFinished("The answer is 42, right?", length: "short"))
  }

  @Test func aStatementBesideAQuestionIsStillCaught() {
    #expect(talk("The answer is 42."))
    #expect(talk("Do you know what it is? The answer is 42."))
    #expect(talk("Here is your essay: Uniforms matter."))
    #expect(talk("Final answer: 42"))
  }

  @Test func aQuestionThatCarriesTheAnswerIsStillRead() {
    // Over 160 characters, or holding a colon, a question may be a finished answer.
    let longQuestion =
      "Isn't it true that "
      + String(repeating: "the answer is clear because of this reason ", count: 6)
      + "?"
    #expect(longQuestion.utf16.count > AnswerGuard.shortQuestion)
    #expect(talk(longQuestion))
    #expect(talk("Final answer: 42, is that right?"))
  }

  @Test func theLengthRuleStillReadsAReplyThatIsAllQuestions() {
    let long = String(repeating: "What do you think? ", count: 60)
    #expect(long.utf16.count > 700)
    #expect(talk(long))
  }

  @Test func aReplyStillArrivingIsReadOnlyUpToItsLastFullSentence() {
    // "...the answer is" may be about to become "...the answer is?", so it waits for its mark.
    #expect(!talk("What do you think the answer is", partial: true))
    #expect(!talk("Try this. What do you think the answer is", partial: true))
    #expect(talk("The answer is 42.", partial: true))
    // The finished reply is read in full.
    #expect(talk("The answer is 42"))
  }

  @Test func withoutQuestionsKeepsStatementsAndDropsShortQuestions() {
    #expect(AnswerGuard.withoutQuestions("Look. Why? Then go!") == "Look. Then go!")
    #expect(AnswerGuard.withoutQuestions("no end mark") == "no end mark")
    #expect(AnswerGuard.withoutQuestions("no end mark", partial: true) == "")
    #expect(AnswerGuard.withoutQuestions("") == "")
  }
}
