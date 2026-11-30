import XCTest

@MainActor
final class HeuristicsUITests: XCTestCase {
  override func setUp() {
    continueAfterFailure = false
  }

  private func paste(_ app: XCUIApplication, _ text: String) {
    let box = app.textViews["assignment-text"]
    box.tap()
    box.typeText(text)
    app.putKeyboardAway()
  }

  /// A clear kind shows "Looks like", and Use this picks it. Nothing is picked before that.
  func testLooksLikeShowsAndUseThisPicksTheKind() {
    let app = XCUIApplication()
    app.launchArguments = ["-focus-fresh-data", "-focus-no-ai"]
    app.launch()
    app.buttons["welcome-start"].tap()
    paste(app, "Write a five paragraph essay about courage. Include a thesis.")
    let line = app.staticTexts["looks-like"]
    XCTAssertTrue(line.waitForExistence(timeout: 5))
    XCTAssertEqual(line.label, "Looks like: Essay.")
    XCTAssertFalse(app.buttons["kind-Essay"].isSelected)
    let use = app.buttons["use-looks-like"]
    use.tap()
    XCTAssertFalse(app.staticTexts["looks-like"].exists)
    XCTAssertTrue(app.buttons["kind-Essay"].isSelected)
  }

  /// The requirement lines wait in a collapsed card in the editor and open to the copied lines.
  func testTheAssignmentSaysCardOpensWithCopiedLines() {
    let app = XCUIApplication()
    app.launchArguments = ["-focus-fresh-data", "-focus-no-ai"]
    app.launch()
    app.buttons["welcome-start"].tap()
    paste(app, "Write an essay. Include a thesis. Use at least 3 sources.")
    let suggest = app.buttons["suggest-steps"]
    app.scrollTo(suggest)
    suggest.tap()
    let toggle = app.buttons["assignment-says-toggle"]
    app.scrollTo(toggle)
    XCTAssertTrue(toggle.waitForExistence(timeout: 5))
    XCTAssertFalse(app.staticTexts["assignment-says-line"].exists)
    toggle.tap()
    XCTAssertTrue(app.staticTexts["assignment-says-line"].waitForExistence(timeout: 5))
    XCTAssertEqual(
      app.staticTexts.matching(identifier: "assignment-says-line").count, 2)
  }
}
