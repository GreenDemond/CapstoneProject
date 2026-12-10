import Foundation

/// Reads the steps back out of a course line (COURSE1). A line is "<Kind>: step / step / step",
/// cut to the line limit, so the last step may be cut and a step that held " / " reads as two.
/// The app says "from last time" and never calls them the student's exact steps.
public enum CourseSteps {
  /// The steps in one course line's text. Empty when the line has no ": " or no steps. When the
  /// line is as long as the limit, its last step may be cut, so it is dropped.
  public static func steps(from text: String) -> [String] {
    guard let colon = text.range(of: ": ") else { return [] }
    var pieces = String(text[colon.upperBound...])
      .components(separatedBy: " / ")
      .map { Text.trimmed($0) }
      .filter { !$0.isEmpty }
    if text.utf16.count >= LearnerRecord.entryLength, !pieces.isEmpty { pieces.removeLast() }
    return Array(pieces.prefix(LearnerRecord.courseStepLimit))
  }

  /// A class label compared the way the student would: trimmed and without letter case.
  static func key(_ label: String) -> String {
    Text.trimmed(label).lowercased()
  }

  /// The steps from the newest course line for this class, or an empty list.
  public static func latest(forClass label: String?, in record: LearnerRecord) -> [String] {
    guard let label, !key(label).isEmpty else { return [] }
    let line =
      record.entries
      .filter { $0.kind == .course && $0.courseLabel.map(key) == key(label) }
      .max { $0.date < $1.date }
    return line.map { steps(from: $0.text) } ?? []
  }
}
