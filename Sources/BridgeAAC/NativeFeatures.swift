#if os(iOS)
import SwiftUI
import UIKit
import AppIntents
import AVFoundation
import WatchConnectivity

enum NativeStore {
    private static var defaults: UserDefaults { .standard }

    static var phrases: [String] {
        get { defaults.stringArray(forKey: "bridge.phrases") ?? [] }
        set { defaults.set(Array(newValue.prefix(50)), forKey: "bridge.phrases") }
    }

    static var voiceIdentifier: String? {
        get { defaults.string(forKey: "bridge.voiceIdentifier") }
        set { defaults.set(newValue, forKey: "bridge.voiceIdentifier") }
    }

    static var language: String {
        get { defaults.string(forKey: "bridge.language") ?? AVSpeechSynthesisVoice.currentLanguageCode() }
        set { defaults.set(newValue, forKey: "bridge.language") }
    }

    static var rate: Float {
        get { defaults.object(forKey: "bridge.rate") as? Float ?? 1.0 }
        set { defaults.set(newValue, forKey: "bridge.rate") }
    }

    static var labels: [String: String] {
        get { defaults.dictionary(forKey: "bridge.labels") as? [String: String] ?? [:] }
        set { defaults.set(newValue, forKey: "bridge.labels") }
    }

    static func label(_ key: String, _ fallback: String) -> String {
        labels[key] ?? fallback
    }
}

final class WatchLink: NSObject, WCSessionDelegate {
    static let shared = WatchLink()

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func push() {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        guard session.activationState == .activated, session.isPaired, session.isWatchAppInstalled else { return }
        try? session.updateApplicationContext([
            "phrases": NativeStore.phrases,
            "lang": NativeStore.language,
            "rate": Double(NativeStore.rate),
            "labels": NativeStore.labels,
        ])
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if activationState == .activated { push() }
    }

    func sessionWatchStateDidChange(_ session: WCSession) {
        push()
    }

    func sessionDidBecomeInactive(_ session: WCSession) {}

    func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }
}

@MainActor
final class IntentSpeaker: NSObject, AVSpeechSynthesizerDelegate {
    static let shared = IntentSpeaker()
    private let synthesizer = AVSpeechSynthesizer()
    private var continuation: CheckedContinuation<Void, Never>?

    override init() {
        super.init()
        synthesizer.delegate = self
    }

    func speak(_ text: String) async {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .spokenAudio, options: [.duckOthers])
        try? session.setActive(true)
        if synthesizer.isSpeaking { synthesizer.stopSpeaking(at: .immediate) }
        finish()
        let utterance = AVSpeechUtterance(string: trimmed)
        if let id = NativeStore.voiceIdentifier, let voice = AVSpeechSynthesisVoice(identifier: id) {
            utterance.voice = voice
        } else {
            utterance.voice = BridgeNativeCoordinator.bestVoice(for: NativeStore.language)
        }
        let scaled = AVSpeechUtteranceDefaultSpeechRate * min(max(NativeStore.rate, 0.4), 2.0)
        utterance.rate = min(max(scaled, AVSpeechUtteranceMinimumSpeechRate), AVSpeechUtteranceMaximumSpeechRate)
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            continuation = c
            synthesizer.speak(utterance)
        }
    }

    private func finish() {
        continuation?.resume()
        continuation = nil
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finish() }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finish() }
    }
}

struct SavedPhrase: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Saved Phrase"
    static var defaultQuery = SavedPhraseQuery()

    var id: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(id)")
    }
}

struct SavedPhraseQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [SavedPhrase] {
        identifiers.map { SavedPhrase(id: $0) }
    }

    func entities(matching string: String) async throws -> [SavedPhrase] {
        NativeStore.phrases
            .filter { $0.localizedCaseInsensitiveContains(string) }
            .map { SavedPhrase(id: $0) }
    }

    func suggestedEntities() async throws -> [SavedPhrase] {
        NativeStore.phrases.map { SavedPhrase(id: $0) }
    }
}

struct SpeakSavedPhraseIntent: AppIntent {
    static var title: LocalizedStringResource = "Say a Saved Phrase"
    static var description = IntentDescription("Says one of your saved BridgeAAC phrases out loud, without opening the app.")
    static var openAppWhenRun = false

    @Parameter(title: "Phrase")
    var phrase: SavedPhrase

    static var parameterSummary: some ParameterSummary {
        Summary("Say \(\.$phrase)")
    }

    @MainActor
    func perform() async throws -> some IntentResult {
        await IntentSpeaker.shared.speak(phrase.id)
        return .result()
    }
}

struct SpeakTextIntent: AppIntent {
    static var title: LocalizedStringResource = "Speak Text"
    static var description = IntentDescription("Says any text out loud with the voice you use in BridgeAAC.")
    static var openAppWhenRun = false

    @Parameter(title: "Text", inputOptions: String.IntentInputOptions(multiline: true))
    var text: String

    static var parameterSummary: some ParameterSummary {
        Summary("Speak \(\.$text)")
    }

    @MainActor
    func perform() async throws -> some IntentResult {
        await IntentSpeaker.shared.speak(text)
        return .result()
    }
}

struct OpenKeyboardIntent: AppIntent {
    static var title: LocalizedStringResource = "Open the Keyboard"
    static var description = IntentDescription("Opens BridgeAAC with the keyboard ready for typing.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        BridgeNativeCoordinator.shared.runCommand("keyboard")
        return .result()
    }
}

struct BridgeShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: SpeakSavedPhraseIntent(),
            phrases: [
                "Say \(\.$phrase) with \(.applicationName)",
                "Say a phrase with \(.applicationName)",
                "Speak a saved phrase in \(.applicationName)"
            ],
            shortTitle: "Say a Phrase",
            systemImageName: "text.bubble"
        )
        AppShortcut(
            intent: SpeakTextIntent(),
            phrases: [
                "Speak with \(.applicationName)",
                "Talk with \(.applicationName)"
            ],
            shortTitle: "Speak Text",
            systemImageName: "speaker.wave.2"
        )
        AppShortcut(
            intent: OpenKeyboardIntent(),
            phrases: [
                "Type with \(.applicationName)",
                "Open the \(.applicationName) keyboard"
            ],
            shortTitle: "Open Keyboard",
            systemImageName: "keyboard"
        )
    }
}

enum QuickAction {
    static let say = "org.bridgeaac.say"
    static let keyboard = "org.bridgeaac.keyboard"

    @MainActor
    static func update(phrases: [String]) {
        var items: [UIApplicationShortcutItem] = phrases.prefix(3).map { text in
            UIApplicationShortcutItem(
                type: say,
                localizedTitle: text,
                localizedSubtitle: NativeStore.label("say", "Say"),
                icon: UIApplicationShortcutIcon(systemImageName: "text.bubble"),
                userInfo: ["text": text as NSString]
            )
        }
        items.append(
            UIApplicationShortcutItem(
                type: keyboard,
                localizedTitle: NativeStore.label("keyboard", "Keyboard"),
                localizedSubtitle: nil,
                icon: UIApplicationShortcutIcon(systemImageName: "keyboard"),
                userInfo: nil
            )
        )
        UIApplication.shared.shortcutItems = items
    }

    @MainActor
    static func handle(_ item: UIApplicationShortcutItem) {
        switch item.type {
        case say:
            if let text = item.userInfo?["text"] as? String {
                BridgeNativeCoordinator.shared.runCommand("say", text)
            }
        case keyboard:
            BridgeNativeCoordinator.shared.runCommand("keyboard")
        default:
            break
        }
    }
}

final class BridgeAppDelegate: NSObject, UIApplicationDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        WatchLink.shared.start()
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        if let item = options.shortcutItem {
            Task { @MainActor in QuickAction.handle(item) }
        }
        let config = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        config.delegateClass = BridgeSceneDelegate.self
        return config
    }
}

final class BridgeSceneDelegate: NSObject, UIWindowSceneDelegate {
    func windowScene(
        _ windowScene: UIWindowScene,
        performActionFor shortcutItem: UIApplicationShortcutItem,
        completionHandler: @escaping (Bool) -> Void
    ) {
        Task { @MainActor in
            QuickAction.handle(shortcutItem)
            completionHandler(true)
        }
    }
}

struct BoardCommands: Commands {
    @ObservedObject var coordinator: BridgeNativeCoordinator

    var body: some Commands {
        CommandMenu(coordinator.label("board", "Board")) {
            Button(coordinator.label("speak", "Speak")) { coordinator.runCommand("speak") }
                .keyboardShortcut(.return, modifiers: .command)
            Button(coordinator.label("clear", "Clear Message")) { coordinator.runCommand("clear") }
                .keyboardShortcut("k", modifiers: .command)
            Divider()
            Button(coordinator.label("home", "Home")) { coordinator.runCommand("home") }
                .keyboardShortcut("h", modifiers: [.command, .shift])
            Button(coordinator.label("back", "Back")) { coordinator.runCommand("back") }
                .keyboardShortcut("[", modifiers: .command)
            Divider()
            Button(coordinator.label("keyboard", "Keyboard")) { coordinator.runCommand("keyboard") }
                .keyboardShortcut("t", modifiers: .command)
            Button(coordinator.label("phrases", "Phrases")) { coordinator.runCommand("phrases") }
                .keyboardShortcut("p", modifiers: [.command, .shift])
        }
        CommandGroup(replacing: .appSettings) {
            Button(coordinator.label("settings", "Settings")) { coordinator.runCommand("settings") }
                .keyboardShortcut(",", modifiers: .command)
        }
    }
}

extension BridgeNativeCoordinator {
    func label(_ key: String, _ fallback: String) -> String {
        labels[key] ?? fallback
    }

    func runCommand(_ name: String, _ argument: String? = nil) {
        guard isWebReady, let webView = webView else {
            pendingCommands.append((name: name, argument: argument))
            return
        }
        webView.callAsyncJavaScript(
            "if (window.__bridgeCommand) { window.__bridgeCommand(name, arg); }",
            arguments: ["name": name, "arg": argument ?? ""],
            in: nil,
            in: .page,
            completionHandler: nil
        )
    }

    func flushPendingCommands() {
        let queued = pendingCommands
        pendingCommands.removeAll()
        for command in queued { runCommand(command.name, command.argument) }
    }

    func receivePhrases(_ body: [String: Any]) {
        let phrases = (body["phrases"] as? [String] ?? []).filter { !$0.isEmpty }
        NativeStore.phrases = phrases
        if let lang = body["lang"] as? String, !lang.isEmpty { NativeStore.language = lang }
        if let rate = body["rate"] as? Double, rate.isFinite { NativeStore.rate = Float(min(max(rate, 0.4), 2.0)) }
        if let newLabels = body["labels"] as? [String: String] {
            NativeStore.labels = newLabels
            labels = newLabels
        }
        QuickAction.update(phrases: phrases)
        BridgeShortcuts.updateAppShortcutParameters()
        WatchLink.shared.push()
    }

    static func personalVoiceStatus() -> String {
        switch AVSpeechSynthesizer.personalVoiceAuthorizationStatus {
        case .authorized: return "authorized"
        case .denied: return "denied"
        case .unsupported: return "unsupported"
        default: return "notDetermined"
        }
    }

    func requestPersonalVoice() {
        AVSpeechSynthesizer.requestPersonalVoiceAuthorization { _ in
            Task { @MainActor in self.refreshVoices() }
        }
    }

    func refreshVoices() {
        webView?.evaluateJavaScript(serializedNativeVoicesJS() + " if (window.__bridgeVoicesChanged) { window.__bridgeVoicesChanged(); }")
    }
}
#endif
