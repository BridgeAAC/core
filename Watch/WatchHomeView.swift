import SwiftUI

struct CoreWord: Identifiable {
    let id: String
    let fallback: String
    let symbol: String
    let color: Color
    var dark = false
}

private let coreWords: [CoreWord] = [
    CoreWord(id: "yes", fallback: "Yes", symbol: "checkmark", color: .green),
    CoreWord(id: "no", fallback: "No", symbol: "xmark", color: .red),
    CoreWord(id: "help", fallback: "Help", symbol: "hand.raised.fill", color: .orange, dark: true),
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
                .toolbar(.hidden, for: .navigationBar)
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

    private let spacing: CGFloat = 5

    var body: some View {
        GeometryReader { geo in
            let rows = CGFloat((coreWords.count + 1) / 2)
            let height = max(40, (geo.size.height - spacing * (rows - 1)) / rows)
            LazyVGrid(
                columns: [GridItem(.flexible(), spacing: spacing), GridItem(.flexible(), spacing: spacing)],
                spacing: spacing
            ) {
                ForEach(coreWords) { word in
                    CoreWordButton(word: word, height: height)
                }
            }
        }
        .padding(.horizontal, 2)
        .onAppear { speaker.prepare(language: store.language) }
    }
}

private struct CoreWordButton: View {
    @EnvironmentObject private var store: WatchStore
    @EnvironmentObject private var speaker: WatchSpeaker

    let word: CoreWord
    let height: CGFloat

    var body: some View {
        let label = store.label(word.id, word.fallback)
        Button {
            speaker.say(label, language: store.language, rate: store.rate)
        } label: {
            VStack(spacing: 1) {
                Image(systemName: word.symbol)
                    .font(.system(size: min(20, height * 0.34), weight: .bold))
                Text(label)
                    .font(.system(size: min(15, height * 0.26), weight: .semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.55)
            }
            .frame(maxWidth: .infinity, minHeight: height, maxHeight: height)
            .background(word.color, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            .foregroundStyle(word.dark ? Color.black : Color.white)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityAddTraits(.isButton)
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
