import SwiftUI
import WidgetKit

struct LaunchEntry: TimelineEntry {
    let date: Date
}

struct LaunchProvider: TimelineProvider {
    func placeholder(in context: Context) -> LaunchEntry {
        LaunchEntry(date: .now)
    }

    func getSnapshot(in context: Context, completion: @escaping (LaunchEntry) -> Void) {
        completion(LaunchEntry(date: .now))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<LaunchEntry>) -> Void) {
        completion(Timeline(entries: [LaunchEntry(date: .now)], policy: .never))
    }
}

struct LaunchView: View {
    @Environment(\.widgetFamily) private var family

    private let symbol = "bubble.left.and.bubble.right.fill"

    var body: some View {
        content
            .containerBackground(for: .widget) { Color.clear }
            .accessibilityLabel("BridgeAAC")
    }

    @ViewBuilder
    private var content: some View {
        switch family {
        case .accessoryRectangular:
            HStack(spacing: 6) {
                Image(systemName: symbol)
                    .font(.title3)
                Text("BridgeAAC")
                    .font(.headline)
                    .widgetAccentable()
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        case .accessoryCorner:
            Image(systemName: symbol)
                .font(.title3)
                .widgetLabel("BridgeAAC")
        case .accessoryInline:
            Label("BridgeAAC", systemImage: symbol)
        default:
            ZStack {
                AccessoryWidgetBackground()
                Image(systemName: symbol)
                    .font(.title3)
                    .widgetAccentable()
            }
        }
    }
}

@main
struct BridgeAACComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "BridgeAACLaunch", provider: LaunchProvider()) { _ in
            LaunchView()
        }
        .configurationDisplayName("BridgeAAC")
        .description("Open BridgeAAC from your watch face.")
        .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryRectangular, .accessoryInline])
    }
}
