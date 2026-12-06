import AppCore
import AppKit
import SkillEngine
import SwiftUI

/// 설정에서 "글자 팝업" 유리 값을 움직이는 동안, 설정 창 옆에 진짜 팝업(PopupView)을 띄워 바로 보여준다.
/// 목록은 실제로 ⌥Space를 눌렀을 때와 같게: 설정에서 켠 스킬, 팝업에 고른 에이전트.
@MainActor
package final class AppearancePreview {
    private let model = PopupModel()
    private let store: SkillStore
    private let agents: AgentStore
    private lazy var host: GlassPreviewPanel = {
        let hosting = FittingHostingView(rootView: PopupView(model: model))
        hosting.sizingOptions = [.intrinsicContentSize]
        return GlassPreviewPanel(content: hosting, size: { hosting.fittingSize }) { [model] shown in model.isShown = shown }
    }()

    package init(store: SkillStore, agents: AgentStore) {
        self.store = store
        self.agents = agents
        model.selectedText = L("미리보기 — 실제 팝업이 이렇게 보여요", "Preview — this is how the popup looks")
    }

    package func editing(_ active: Bool) {
        if active { refresh() }
        host.editing(active)
    }

    package func hideNow() { host.hideNow() }

    private func refresh() {
        store.refresh()
        model.allActions = store.visibleSkills.enumerated().map { PopupAction.skill($1, number: $0 + 1) }
        model.agents = agents.allAgents
        model.agent = agents.agent(for: .popup)
        model.message = store.problem
        model.isPresented = true
    }
}
