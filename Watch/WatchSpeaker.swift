import AVFoundation
import WatchKit

@MainActor
final class WatchSpeaker: NSObject, ObservableObject, AVSpeechSynthesizerDelegate {
    static let shared = WatchSpeaker()

    @Published private(set) var speaking: String?

    private let synthesizer = AVSpeechSynthesizer()
    private var cachedVoice: (language: String, voice: AVSpeechSynthesisVoice?)?
    private var sessionConfigured = false

    override init() {
        super.init()
        synthesizer.delegate = self
    }

    func say(_ text: String, language: String, rate: Double) {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        activateSession()
        if synthesizer.isSpeaking { synthesizer.stopSpeaking(at: .immediate) }
        let utterance = AVSpeechUtterance(string: trimmed)
        utterance.voice = voice(for: language)
        let scaled = AVSpeechUtteranceDefaultSpeechRate * Float(min(max(rate, 0.4), 2.0))
        utterance.rate = min(max(scaled, AVSpeechUtteranceMinimumSpeechRate), AVSpeechUtteranceMaximumSpeechRate)
        speaking = trimmed
        WKInterfaceDevice.current().play(.click)
        synthesizer.speak(utterance)
    }

    func stop() {
        synthesizer.stopSpeaking(at: .immediate)
        speaking = nil
    }

    func prepare(language: String) {
        _ = voice(for: language)
    }

    private func activateSession() {
        let session = AVAudioSession.sharedInstance()
        if !sessionConfigured {
            try? session.setCategory(.playback, mode: .spokenAudio, policy: .default, options: [])
            sessionConfigured = true
        }
        try? session.setActive(true)
    }

    private func finished() {
        guard !synthesizer.isSpeaking else { return }
        speaking = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func voice(for language: String) -> AVSpeechSynthesisVoice? {
        if let cached = cachedVoice, cached.language == language { return cached.voice }
        let found = Self.lookupVoice(for: language)
        cachedVoice = (language, found)
        return found
    }

    private static func lookupVoice(for language: String) -> AVSpeechSynthesisVoice? {
        let prefix = language.split(separator: "-").first.map(String.init)?.lowercased() ?? language.lowercased()
        let matches = AVSpeechSynthesisVoice.speechVoices().filter {
            $0.language.lowercased() == language.lowercased() || $0.language.lowercased().hasPrefix(prefix + "-")
        }
        let best = matches.max { a, b in
            if a.quality.rawValue != b.quality.rawValue { return a.quality.rawValue < b.quality.rawValue }
            return a.language.lowercased() != language.lowercased() && b.language.lowercased() == language.lowercased()
        }
        return best ?? AVSpeechSynthesisVoice(language: language)
            ?? AVSpeechSynthesisVoice(language: AVSpeechSynthesisVoice.currentLanguageCode())
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finished() }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finished() }
    }
}
