import SwiftUI

struct CoreWord: Identifiable {
    let id: String
    let fallback: String
    let symbol: String
    let color: Color
}

private let coreWords: [CoreWord] = [
    CoreWord(id: "yes", fallback: "Yes", symbol: "checkmark", color: .green),
    CoreWord(id: "no", fallback: "No", symbol: "xmark", color: .red),
    CoreWord(id: "help", fallback: "Help", symbol: "hand.raised.fill", color: .orange),
    CoreWord(id: "stop", fallback: "Stop", symbol: "stop.fill", color: .pink),
    CoreWord(id: "more", fallback: "More", symbol: "plus", color: .blue),
    CoreWord(id: "bathroom", fallback: "Bathroom", symbol: "toilet.fill", color: .teal),
]

struct WatchHomeView: View {
    @EnvironmentObject private var store: WatchStore
    @EnvironmentObject private var speaker: WatchSpeaker

    var body: some View {
        TabView {
            CoreWordsPage()
            PhrasesPage()
        }
        .tabViewStyle(.verticalPage)
        .overlay {
            if let text = speaker.speaking {
                SpeakingOverlay(text: text) { speaker.stop() }
            }
        }
    }
}

private struct CoreWordsPage: View {
    @EnvironmentObject private var store: WatchStore
    @EnvironmentObject private var speaker: WatchSpeaker

    private let columns = [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)]

    var body: some View {
        LazyVGrid(columns: columns, spacing: 6) {
            ForEach(coreWords) { word in
                let label = store.label(word.id, word.fallback)
                Button {
                    speaker.say(label, language: store.language, rate: store.rate)
                } label: {
                    VStack(spacing: 2) {
                        Image(systemName: word.symbol)
                            .font(.system(size: 18, weight: .bold))
                        Text(label)
                            .font(.system(size: 14, weight: .semibold))
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                    }
                    .frame(maxWidth: .infinity, minHeight: 50)
                }
                .buttonStyle(.borderedProminent)
                .tint(word.color)
                .accessibilityLabel(label)
            }
        }
        .padding(.horizontal, 2)
    }
}

private struct PhrasesPage: View {
    @EnvironmentObject private var store: WatchStore
    @EnvironmentObject private var speaker: WatchSpeaker

    var body: some View {
        List {
            TextFieldLink(prompt: Text(store.label("say", "Say"))) {
                Label(store.label("keyboard", "Keyboard"), systemImage: "keyboard")
            } onSubmit: { text in
                speaker.say(text, language: store.language, rate: store.rate)
            }

            if store.phrases.isEmpty {
                Text("Save phrases in BridgeAAC on your iPhone and they will show up here.")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            } else {
                Section(store.label("phrases", "Phrases")) {
                    ForEach(Array(store.phrases.enumerated()), id: \.offset) { _, phrase in
                        Button(phrase) {
                            speaker.say(phrase, language: store.language, rate: store.rate)
                        }
                    }
                }
            }
        }
    }
}

private struct SpeakingOverlay: View {
    let text: String
    let onStop: () -> Void

    var body: some View {
        Button(action: onStop) {
            ZStack {
                Color.black.opacity(0.92)
                Text(text)
                    .font(.system(size: 24, weight: .bold))
                    .multilineTextAlignment(.center)
                    .minimumScaleFactor(0.4)
                    .padding()
            }
        }
        .buttonStyle(.plain)
        .ignoresSafeArea()
        .accessibilityLabel(text)
        .accessibilityHint("Double tap to stop")
    }
}
