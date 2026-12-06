import SkillEngine
import AppCore
import AppKit
import SwiftUI

/// 설정에서 "파일 휠"·"창" 유리 값을 움직이는 동안 설정 창 옆에 실제 화면을 띄운다.
/// - 휠: 진짜 WheelView(사진 하나를 끌었을 때의 변환 휠, 첫 칸을 펼친 모습 — 꽃잎·가운데 원·밑판·2단계 링이 다 보이게)
/// - 창: 진짜 What is it?(요약) 창에 예시 글을 넣은 것
@MainActor
final class FileGlassPreview {
    private let wheelModel = WheelModel(layout: .image())
    private let windowPresence = PanelPresence()
    private let makeLayout: () -> WheelLayout
    private let windowAgent: () -> Agent

    private lazy var wheelHost: GlassPreviewPanel = {
        let hosting = NSHostingView(rootView: WheelView(model: wheelModel))
        return GlassPreviewPanel(content: hosting, size: { [wheelModel] in
            NSSize(width: wheelModel.geometry.side, height: wheelModel.geometry.side)
        }) { [wheelModel] shown in wheelModel.isShown = shown }
    }()

    private var windowModel: WhatIsModel?
    private lazy var windowHost: GlassPreviewPanel = {
        let model = WhatIsModel(agent: windowAgent(), fileName: L("예시 문서.pdf", "Sample document.pdf"))
        model.characters = 4_820
        model.readingMinutes = 8
        model.summary = L(
            "**한 줄 요약** — 설정 › 모양에서 고른 창 유리가 이렇게 보여요.\n\n• 흐림: 뒤 화면을 얼마나 뿌옇게 할지\n• 틴트: 밝기 색을 얼마나 진하게 덧칠할지\n• 밝기: 밝으면 어두운 글자, 어두우면 흰 글자\n\n요약·편집·검토 창과 진행 카드, 애드온 창이 모두 이 값을 따라요.",
            "**In one line** — this is how windows look with the glass you chose in Settings › Appearance.\n\n• Blur: how frosted the background looks\n• Tint: how strongly the brightness color is laid on\n• Brightness: light gives dark text, dark gives white text\n\nSummary, editor and review windows, progress cards and add-on windows all follow these values.")
        model.summaryPhase = .done
        windowModel = model
        let size = NSSize(width: WhatIsView.cardSize.width + WhatIsView.margin * 2, height: WhatIsView.cardSize.height + WhatIsView.margin * 2)
        let hosting = NSHostingView(rootView: PresenceWrap(presence: windowPresence, content: WhatIsView(model: model, close: {}, switchMode: {}, copy: {})))
        return GlassPreviewPanel(content: hosting, size: { size }) { [windowPresence] shown in windowPresence.shown = shown }
    }()

    init(layout: @escaping () -> WheelLayout, agent: @escaping () -> Agent) {
        makeLayout = layout
        windowAgent = agent
        windowPresence.shown = false
    }

    func editing(_ target: GlassTarget, _ active: Bool) {
        switch target {
        case .wheel:
            if active, !wheelModel.isShown {
                wheelModel.setLayout(makeLayout())
                wheelModel.pointerMoved(to: CGPoint(x: 0, y: 100))   // 휠 준비(prewarm)와 같은 자리: 첫 칸을 펼친다
            }
            wheelHost.editing(active)
        case .window:
            windowHost.editing(active)
        case .popup:
            break
        }
    }

    func hideNow(except target: GlassTarget?) {
        if target != .wheel { wheelHost.hideNow() }
        if target != .window { windowHost.hideNow() }
    }
}

extension FileFeatureController {
    /// 설정 › 일반 › 모양: 휠·창 미리보기. 글자 팝업 미리보기는 글자 기능 쪽에서 띄운다.
    package func glassPreview(_ target: GlassTarget, active: Bool) {
        glassPreviewer.editing(target, active)
    }

    /// 다른 대상의 미리보기를 띄울 때 나머지는 바로 숨긴다
    package func hideGlassPreview(except target: GlassTarget?) {
        glassPreviewer.hideNow(except: target)
    }
}
