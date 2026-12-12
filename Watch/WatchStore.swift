import Foundation
import WatchConnectivity

struct WatchSnapshot: Sendable {
    var phrases: [String]
    var language: String
    var rate: Double
    var labels: [String: String]

    init?(context: [String: Any]) {
        guard let phrases = context["phrases"] as? [String] else { return nil }
        self.phrases = Array(phrases.filter { !$0.isEmpty }.prefix(50))
        self.language = (context["lang"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? "en"
        self.rate = context["rate"] as? Double ?? 1.0
        self.labels = context["labels"] as? [String: String] ?? [:]
    }
}

@MainActor
final class WatchStore: NSObject, ObservableObject {
    static let shared = WatchStore()

    @Published private(set) var phrases: [String]
    @Published private(set) var language: String
    @Published private(set) var rate: Double
    @Published private(set) var labels: [String: String]

    private let defaults = UserDefaults.standard

    override init() {
        phrases = defaults.stringArray(forKey: "phrases") ?? []
        language = defaults.string(forKey: "lang") ?? Locale.current.identifier.replacingOccurrences(of: "_", with: "-")
        rate = defaults.object(forKey: "rate") as? Double ?? 1.0
        labels = defaults.dictionary(forKey: "labels") as? [String: String] ?? [:]
        super.init()
    }

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func label(_ key: String, _ fallback: String) -> String {
        guard let value = labels[key], !value.isEmpty else { return fallback }
        return value
    }

    func apply(_ snapshot: WatchSnapshot) {
        phrases = snapshot.phrases
        language = snapshot.language
        rate = snapshot.rate
        labels = snapshot.labels
        defaults.set(snapshot.phrases, forKey: "phrases")
        defaults.set(snapshot.language, forKey: "lang")
        defaults.set(snapshot.rate, forKey: "rate")
        defaults.set(snapshot.labels, forKey: "labels")
    }
}

extension WatchStore: WCSessionDelegate {
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        guard let snapshot = WatchSnapshot(context: session.receivedApplicationContext) else { return }
        Task { @MainActor in self.apply(snapshot) }
    }

    nonisolated func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        guard let snapshot = WatchSnapshot(context: applicationContext) else { return }
        Task { @MainActor in self.apply(snapshot) }
    }
}
