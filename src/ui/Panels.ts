import { bus, state } from '../core/Bus'
import { APPLY, ROLES } from '../data/content'

/** Careers side-quest — role list → 3-step apply form (Blueprint S9 / content map #12). */
export class Panels {
  private scrim: HTMLElement
  private panel: HTMLElement
  private step = 0
  private role = ''

  constructor(parent: HTMLElement) {
    this.scrim = document.createElement('div')
    this.scrim.className = 'panel-scrim'
    this.panel = document.createElement('div')
    this.panel.className = 'panel'
    this.panel.setAttribute('role', 'dialog')
    this.panel.setAttribute('aria-label', 'Careers')
    parent.appendChild(this.scrim)
    parent.appendChild(this.panel)

    this.scrim.addEventListener('click', () => this.close())
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.panelOpen) this.close() })

    bus.on('panel', (which: string | null) => {
      if (which === 'careers') this.openCareers()
      else if (!which) this.close()
    })
  }

  private open(): void {
    state.panelOpen = true
    this.scrim.classList.add('on')
    this.panel.classList.add('on')
  }

  private close(): void {
    state.panelOpen = false
    this.scrim.classList.remove('on')
    this.panel.classList.remove('on')
  }

  private openCareers(): void {
    this.panel.innerHTML = `
      <button class="panel-close" aria-label="Close">✕</button>
      <div class="panel-kicker">JOIN THE TALENT SIDE</div>
      <h2>EVERY EXPERTISE<br>TELLS A JOURNEY.</h2>
      <p class="intro">We hire best-in-class technology experts. If you are one — step onto the platform. Handpicked talent, delivered impact.</p>
      <div class="role-list">
        ${ROLES.map((r) => `
          <div class="role-item" role="button" tabindex="0" data-role="${r.name}">
            <span><div class="r-name">${r.name}</div><div class="r-meta">${r.meta}</div></span>
            <span class="r-go">→</span>
          </div>`).join('')}
      </div>`
    this.wireClose()
    this.panel.querySelectorAll('.role-item').forEach((el) => {
      const go = () => this.openApply((el as HTMLElement).dataset.role!)
      el.addEventListener('click', go)
      el.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') go() })
    })
    this.open()
    this.panel.scrollTop = 0
  }

  private openApply(role: string): void {
    this.role = role
    this.step = 0
    this.renderApply()
  }

  private renderApply(): void {
    const fieldsByStep = [
      `<div class="field"><label>Full name</label><input type="text" id="ap-name" autocomplete="name" /></div>
       <div class="field"><label>Email address</label><input type="email" id="ap-email" autocomplete="email" /></div>
       <div class="field"><label>Phone number</label><input type="tel" id="ap-phone" autocomplete="tel" /></div>`,
      `<div class="field"><label>Primary technologies</label><input type="text" placeholder="e.g. React · Node · Python" /></div>
       <div class="field"><label>Years of experience</label><input type="number" min="0" max="40" /></div>
       <div class="field"><label>Certifications</label><input type="text" /></div>`,
      `<div class="field"><label>Current role</label><input type="text" /></div>
       <div class="field"><label>Notable projects</label><textarea rows="3"></textarea></div>
       <div class="field"><label>LinkedIn / portfolio</label><input type="url" /></div>`,
    ]
    this.panel.innerHTML = `
      <button class="panel-close" aria-label="Close">✕</button>
      <div class="panel-kicker">APPLY — ${this.role.toUpperCase()}</div>
      <h2>${APPLY.steps[this.step].toUpperCase()}</h2>
      <div class="form-steps">${APPLY.steps.map((_, i) => `<span class="${i <= this.step ? 'done' : ''}"></span>`).join('')}</div>
      <form id="apply-form">${fieldsByStep[this.step]}</form>
      <div class="form-nav">
        <button class="btn ghost" id="ap-back">${this.step === 0 ? '← All roles' : '← Back'}</button>
        <button class="btn primary" id="ap-next">${this.step === 2 ? 'Submit application' : 'Proceed →'}</button>
      </div>`
    this.wireClose()
    this.panel.querySelector('#ap-back')!.addEventListener('click', () => {
      if (this.step === 0) this.openCareers()
      else { this.step--; this.renderApply() }
    })
    this.panel.querySelector('#ap-next')!.addEventListener('click', () => {
      if (this.step === 0) {
        const name = this.panel.querySelector('#ap-name') as HTMLInputElement
        const email = this.panel.querySelector('#ap-email') as HTMLInputElement
        if (!name.value.trim()) { name.focus(); return }
        if (!email.checkValidity() || !email.value) { email.focus(); return }
      }
      if (this.step < 2) { this.step++; this.renderApply() }
      else this.renderSuccess()
    })
    this.panel.scrollTop = 0
  }

  private renderSuccess(): void {
    this.panel.innerHTML = `
      <button class="panel-close" aria-label="Close">✕</button>
      <div class="form-ok">
        <div class="ok-mark">✦</div>
        <h3>${APPLY.success.h}</h3>
        <p>${APPLY.success.p}</p>
        <div style="margin-top:26px"><button class="btn primary" id="ap-done">Back to the story →</button></div>
      </div>`
    this.wireClose()
    this.panel.querySelector('#ap-done')!.addEventListener('click', () => this.close())
    bus.emit('sfx', 'success')
  }

  private wireClose(): void {
    this.panel.querySelector('.panel-close')!.addEventListener('click', () => this.close())
  }
}
