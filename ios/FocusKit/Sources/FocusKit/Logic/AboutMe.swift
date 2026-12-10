import Foundation

/// The student's own words about how they work (HOW1). The only way they reach an AI is `text`,
/// which returns nothing unless the student turned the switch on and wrote something. Chat and the
/// step suggestions use it; no other AI move does.
public enum AboutMe {
  /// The cleaned words for the AI, or an empty string. One gate for every caller.
  public static func text(_ settings: Settings, limits: Content.Limits) -> String {
    guard settings.useAboutInAI else { return "" }
    let work = Guide.clean(Text.cut(settings.aboutWork, to: limits.aboutWork))
    let example = Guide.clean(Text.cut(settings.aboutExample, to: limits.aboutExample))
    let joined = [work, example].filter { !$0.isEmpty }.joined(separator: " Example: ")
    return Text.cut(joined, to: limits.aboutTotal)
  }

  /// How many letters in a row, copied word for word, count as repeating the student's words.
  public static let echoLength = 25

  /// True when the reply repeats a run of `echoLength` or more characters from `about`, ignoring
  /// case, punctuation and spacing. It catches word-for-word copies only; a paraphrase passes.
  /// `unless` is text the student wrote in the same chat: a run that is also in it is not counted,
  /// because the reply may fairly repeat what the student just said.
  public static func echoes(_ reply: String, about: String, unless student: String = "") -> Bool {
    let words = squash(about)
    let target = squash(reply)
    let theirs = squash(student)
    guard words.count >= echoLength, target.count >= echoLength else { return false }
    let chars = Array(words)
    for start in 0...(chars.count - echoLength) {
      let window = String(chars[start..<start + echoLength])
      if target.contains(window) && !theirs.contains(window) { return true }
    }
    return false
  }

  /// Lower-case letters and digits only, so spacing and punctuation cannot hide a copy.
  static func squash(_ text: String) -> String {
    String(text.lowercased().filter { $0.isLetter || $0.isNumber })
  }
}
