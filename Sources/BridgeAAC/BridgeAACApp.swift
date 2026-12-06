import SwiftUI
import UniformTypeIdentifiers

#if !SWIFT_PACKAGE
@main
#endif
struct BridgeAACApp: App {
    #if os(iOS)
    @UIApplicationDelegateAdaptor(BridgeAppDelegate.self) private var appDelegate
    #endif
    @StateObject private var bridgeCoordinator = BridgeNativeCoordinator.shared

    var body: some Scene {
        WindowGroup {
            ContentView(coordinator: bridgeCoordinator)
                .ignoresSafeArea()
                .onOpenURL { url in
                    bridgeCoordinator.handleIncomingFile(url: url)
                }
        }
        #if os(iOS)
        .commands {
            BoardCommands(coordinator: bridgeCoordinator)
        }
        #endif
    }
}
