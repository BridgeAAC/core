import SwiftUI

@main
struct BridgeAACWatchApp: App {
    @StateObject private var store = WatchStore.shared
    @StateObject private var speaker = WatchSpeaker.shared

    init() {
        WatchStore.shared.start()
    }

    var body: some Scene {
        WindowGroup {
            WatchHomeView()
                .environmentObject(store)
                .environmentObject(speaker)
        }
    }
}
