import AppKit
import SkillEngine

/// 설정 › 일반 › 모양에서 슬라이더를 움직이는 동안 설정 창 옆에 실제 화면(글자 팝업/파일 휠/창)을 띄워 주는 창.
/// 내용은 실제와 같은 SwiftUI 화면을 그대로 넣고, 같은 설정값(UserDefaults)을 읽으니 슬라이더를 따라 바로 바뀐다.
///
/// 실제 휠과 같은 이유로 "유리 준비"를 한다: 맥은 유리를 처음 그리는 순간 준비를 하는데, 준비가 덜 된 첫 화면은
/// 그냥 흐린 배경으로 그려지고 다시 안 그려진다. 그래서 처음 띄울 땐 거의 투명하게 한 번 그렸다가 다시 띄우고,
/// 슬라이더를 놓은 뒤엔 창을 닫지 않고 투명하게만 숨겨 둔다(한동안 안 쓰면 그때 닫는다).
@MainActor
package final class GlassPreviewPanel {
    private let panel = PopupPanel()
    private let measure: () -> NSSize
    private let setShown: (Bool) -> Void
    private var hideWork: DispatchWorkItem?
    private var parkWork: DispatchWorkItem?
    private var revealWork: DispatchWorkItem?
    /// 띄울 때마다 하나씩 늘린다. 늦게 도착한 "숨기기"가 새로 띄운 걸 지우지 않게.
    private var generation = 0
    private weak var previousKey: NSWindow?

    /// - content: 실제 화면을 담은 호스팅 뷰
    /// - size: 지금 내용의 크기(띄우기 직전에 잰다)
    /// - setShown: 등장/퇴장 애니메이션을 켜고 끈다(실제 화면의 isShown 같은 값)
    package init(content: NSView, size: @escaping () -> NSSize, setShown: @escaping (Bool) -> Void) {
        measure = size
        self.setShown = setShown
        panel.contentView = content
        panel.ignoresMouseEvents = true
    }

    /// 키 창으로 만든다. macOS 26 유리는 키 창이 아니면 "비활성" 모양(뿌옇고 불투명)으로 그려져서,
    /// 키 창으로 뜨는 실제 팝업·휠과 달라 보였다(키 창인 척 isKeyWindow만 바꾸는 건 안 먹혔다).
    /// 원래 키 창(설정 창)은 기억해 뒀다가 숨길 때 돌려준다. 슬라이더를 끄는 중이어도 끌기는 그대로 이어진다.
    private func takeKey() {
        if let current = NSApp.keyWindow, current !== panel { previousKey = current }
        panel.makeKey()
    }

    private func giveBackKey() {
        guard panel.isKeyWindow else { return }
        previousKey?.makeKey()
    }

    /// 슬라이더를 잡았을 때(true)/놓았을 때(false)
    package func editing(_ active: Bool) {
        hideWork?.cancel()
        if active {
            show()
        } else {
            let work = DispatchWorkItem { [weak self] in self?.hide() }
            hideWork = work
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.6, execute: work)
        }
    }

    /// 다른 대상 미리보기를 띄울 때: 이건 바로 숨긴다
    package func hideNow() {
        hideWork?.cancel()
        generation += 1
        if let reveal = revealWork {
            // 아직 준비 중이었으면 통째로 닫는다(다음에 다시 준비부터)
            reveal.cancel()
            revealWork = nil
            giveBackKey()
            panel.orderOut(nil)
            setShown(false)
            return
        }
        guard panel.isVisible, panel.alphaValue > 0 else { return }
        setShown(false)
        panel.alphaValue = 0
        giveBackKey()
        schedulePark()
    }

    private func show() {
        generation += 1
        parkWork?.cancel()
        if panel.isVisible, revealWork == nil {
            // 이미 준비된 창: 자리만 다시 맞추고 보이게
            place()
            panel.alphaValue = 1
            setShown(true)
            takeKey()
            return
        }
        guard !panel.isVisible else { return }   // 준비 중
        // 내용이 실제로 그려진 다음(한 박자 뒤)에 크기를 재야 한다 — 바로 재면 0×0이라 안 보였다.
        DispatchQueue.main.async { [weak self] in
            guard let self, self.place() else { return }
            self.panel.alphaValue = 0.02
            self.panel.orderFrontRegardless()
            self.setShown(true)
            let work = DispatchWorkItem { [weak self] in
                guard let self else { return }
                self.revealWork = nil
                self.panel.orderOut(nil)
                self.panel.alphaValue = 1
                self.panel.orderFrontRegardless()
                self.takeKey()
            }
            self.revealWork = work
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35, execute: work)
        }
    }

    private func hide() {
        setShown(false)
        let current = generation
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self] in
            guard let self, self.generation == current else { return }
            self.panel.alphaValue = 0
            self.giveBackKey()
        }
        schedulePark()
    }

    /// 한동안 안 쓰면 창을 닫는다(다음엔 다시 준비부터)
    private func schedulePark() {
        parkWork?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self, self.panel.alphaValue == 0 else { return }
            self.panel.orderOut(nil)
        }
        parkWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 30, execute: work)
    }

    /// 설정 창 오른쪽에(자리가 없으면 왼쪽에) 세로 가운데로.
    @discardableResult
    private func place() -> Bool {
        panel.contentView?.layoutSubtreeIfNeeded()
        let size = measure()
        guard size.width > 0, size.height > 0 else { return false }
        let settings = NSApp.windows.first { $0.isVisible && $0.title.hasSuffix(L("설정", "Settings")) }?.frame
        let screen = settings.flatMap { frame in NSScreen.screens.first { $0.frame.intersects(frame) } } ?? NSScreen.main
        let visible = screen?.visibleFrame ?? settings ?? .zero
        let anchor = settings ?? visible
        var x = anchor.maxX - 16
        if x + size.width > visible.maxX { x = anchor.minX - size.width + 16 }
        let y = anchor.midY - size.height / 2
        let origin = NSPoint(x: max(visible.minX, x), y: min(max(visible.minY, y), visible.maxY - size.height))
        panel.setFrame(NSRect(origin: origin, size: size), display: true)
        return true
    }
}
