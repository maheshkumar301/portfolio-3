import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';

type SportKind = 'ALL' | 'SOCCER' | 'BASEBALL' | 'BASKETBALL';
type PickSide = 'A' | 'DRAW' | 'B';

interface MatchFixture {
  id: string;
  sport: Exclude<SportKind, 'ALL'>;
  league: string;
  venue: string;
  periodLabel: string;
  secondsElapsed: number;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  oddsA: number;
  oddsDraw: number | null;
  oddsB: number;
  flashA?: 'up' | 'down' | null;
  flashB?: 'up' | 'down' | null;
  status: 'LIVE' | 'PAUSED' | 'FINAL';
}

interface PlacedBet {
  id: string;
  matchId: string;
  pickSide: PickSide;
  pickText: string;
  odds: number;
  stake: number;
  potential: number;
  status: 'ACTIVE' | 'WON' | 'LOST';
}

@Component({
  selector: 'app-live-sports',
  template: `
    <div class="sb-shell">
      <div class="top-bar">
        <div class="tabs">
          <button type="button" class="tab" [class.on]="viewMode() === 'play'" (click)="viewMode.set('play')">Live Matches</button>
          <button type="button" class="tab" [class.on]="viewMode() === 'admin'" (click)="viewMode.set('admin')">Match Controls</button>
        </div>

        <div class="wallet-bar">
          @if (lastPayout() > 0) {
            <span class="win-burst num">+{{ lastPayout() }} Coins Won</span>
          }
          <span class="wallet-pill num">Balance: {{ coins() }} Coins</span>
          <button type="button" class="tab" (click)="addFreeCoins()">+500 Free Coins</button>
        </div>
      </div>

      @if (viewMode() === 'play') {
        <div class="sport-filters">
          @for (f of ['ALL', 'SOCCER', 'BASEBALL', 'BASKETBALL']; track f) {
            <button type="button" class="f-pill" [class.on]="sportFilter() === f" (click)="setFilter(f)">
              {{ f === 'ALL' ? 'All Sports (03)' : f === 'SOCCER' ? 'Soccer' : f === 'BASEBALL' ? 'Baseball' : 'Basketball' }}
            </button>
          }
        </div>

        <div class="sb-grid">
          <div class="matches-col">
            @for (m of filteredMatches(); track m.id) {
              <article class="match-card">
                <div class="match-meta">
                  <span>{{ m.sport }} · {{ m.league }} · {{ m.venue }}</span>
                  <span class="clock-pill num" [class.st-ok]="m.status === 'LIVE'" [class.st-warn]="m.status === 'PAUSED'">
                    {{ m.status === 'LIVE' ? 'Live ' + formatClock(m.secondsElapsed) + ' · ' + m.periodLabel : m.status === 'PAUSED' ? 'Market Paused' : 'Final Score' }}
                  </span>
                </div>

                <div class="scoreboard">
                  <div class="team-name">{{ m.teamA }}</div>
                  <div class="score-box num">{{ m.scoreA }} - {{ m.scoreB }}</div>
                  <div class="team-name right">{{ m.teamB }}</div>
                </div>

                @if (m.status === 'LIVE') {
                  <div class="pitch-bar" aria-hidden="true"><span class="ball-dot"></span></div>
                }

                <div class="odds-wrap">
                  <div class="odds-row">
                    <button type="button" class="odds-btn" [class.picked]="isPicked(m.id, 'A')" [class.f-up]="m.flashA === 'up'" [class.f-dn]="m.flashA === 'down'" [disabled]="m.status !== 'LIVE'" (click)="selectOdds(m.id, 'A')">
                      <span>{{ m.teamA }}</span>
                      <b class="num">{{ m.oddsA.toFixed(2) }}x</b>
                    </button>

                    @if (m.oddsDraw !== null) {
                      <button type="button" class="odds-btn" [class.picked]="isPicked(m.id, 'DRAW')" [disabled]="m.status !== 'LIVE'" (click)="selectOdds(m.id, 'DRAW')">
                        <span>Draw</span>
                        <b class="num">{{ m.oddsDraw.toFixed(2) }}x</b>
                      </button>
                    }

                    <button type="button" class="odds-btn" [class.picked]="isPicked(m.id, 'B')" [class.f-up]="m.flashB === 'up'" [class.f-dn]="m.flashB === 'down'" [disabled]="m.status !== 'LIVE'" (click)="selectOdds(m.id, 'B')">
                      <span>{{ m.teamB }}</span>
                      <b class="num">{{ m.oddsB.toFixed(2) }}x</b>
                    </button>
                  </div>

                  @if (m.status === 'PAUSED') {
                    <div class="suspend-mask">Bets paused while play updates</div>
                  }
                </div>

                <div class="match-actions">
                  @if (m.status === 'LIVE') {
                    <button type="button" class="mini-btn" (click)="simulatePlayEvent(m.id)">Score Goal / Point</button>
                    <button type="button" class="mini-btn primary" (click)="finishMatch(m.id)">End Match &amp; Pay Winners &rarr;</button>
                  } @else if (m.status === 'FINAL') {
                    <button type="button" class="mini-btn" (click)="rematch(m.id)">Play New Match</button>
                  }
                </div>
              </article>
            }
          </div>

          <aside class="slip-col">
            <div class="slip-card">
              <span class="lbl">COIN BET SLIP</span>

              @if (selectedBetTarget(); as target) {
                <div class="slip-target">
                  <strong>Pick: {{ target.pickLabel }}</strong>
                  <span class="muted num">{{ target.match.teamA }} vs {{ target.match.teamB }} · {{ target.odds.toFixed(2) }}x</span>
                </div>
              } @else {
                <p class="muted">Click any team odds on the left to choose a winner.</p>
              }

              <label class="fld">
                <span>Coin Stake (Min 10 · Available {{ coins() }})</span>
                <input type="number" min="1" [value]="stakeInput()" (input)="onStakeChange($event)" />
              </label>

              <div class="quick-stakes">
                @for (amt of [50, 100, 250]; track amt) {
                  <button type="button" class="f-pill num" (click)="stakeInput.set(amt); betError.set('')">{{ amt }}</button>
                }
                <button type="button" class="f-pill" (click)="stakeInput.set(coins()); betError.set('')">All</button>
              </div>

              <div class="payout-row">
                <span class="muted">Potential Win</span>
                <b class="num">{{ potentialWin() }} Coins</b>
              </div>

              @if (betError()) { <p class="err-box" role="alert">{{ betError() }}</p> }
              @if (betSuccess()) { <p class="ok-box" role="status">{{ betSuccess() }}</p> }

              <button type="button" class="place-btn" (click)="placeBet()">Place Coin Bet &rarr;</button>
            </div>

            <div class="slip-card">
              <span class="lbl">MY TICKETS ({{ bets().length }})</span>
              @if (bets().length === 0) {
                <p class="muted">No tickets placed yet.</p>
              } @else {
                @for (b of bets(); track b.id) {
                  <div class="ticket-row">
                    <div>
                      <strong>{{ b.pickText }}</strong>
                      <div class="muted num">{{ b.stake }} @ {{ b.odds.toFixed(2) }}x &rarr; {{ b.potential }} Coins</div>
                    </div>
                    <span class="b-status" [class.st-ok]="b.status === 'WON'" [class.st-warn]="b.status === 'LOST'">{{ b.status }}</span>
                  </div>
                }
              }
            </div>
          </aside>
        </div>
      } @else {
        <div class="matches-col">
          @for (m of matches(); track m.id) {
            <div class="slip-card">
              <div class="match-meta">
                <strong>{{ m.teamA }} vs {{ m.teamB }}</strong>
                <span class="clock-pill">{{ m.status }}</span>
              </div>
              <p class="muted num">Odds: {{ m.teamA }} {{ m.oddsA.toFixed(2) }}x · {{ m.teamB }} {{ m.oddsB.toFixed(2) }}x</p>
              <div class="match-actions">
                <button type="button" class="mini-btn" (click)="nudgeOdds(m.id, 'A', 0.15)">Raise A (+0.15)</button>
                <button type="button" class="mini-btn" (click)="nudgeOdds(m.id, 'A', -0.15)">Lower A (-0.15)</button>
                <button type="button" class="mini-btn primary" (click)="toggleLockMatch(m.id)">
                  {{ m.status === 'PAUSED' ? 'Resume Betting' : 'Pause Betting' }}
                </button>
              </div>
            </div>
          }
          @if (adminMsg()) { <p class="err-box">{{ adminMsg() }}</p> }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .sb-shell, .matches-col, .slip-col, .match-card, .slip-card, .slip-target, .fld { display: flex; flex-direction: column; gap: 12px; }
      .slip-target, .fld { gap: 4px; }
      .top-bar, .match-meta, .payout-row, .ticket-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .tabs, .wallet-bar, .sport-filters, .quick-stakes, .match-actions { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .tab, .f-pill, .mini-btn, .clock-pill, .b-status, .lbl, .wallet-pill, .win-burst { font-family: var(--mono); font-size: 11px; }
      .tab, .f-pill, .mini-btn { height: 32px; padding: 0 11px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg-alt); color: var(--fg); }
      .tab.on, .f-pill.on, .mini-btn.primary { background: var(--fg); border-color: var(--fg); color: var(--bg); }
      .wallet-pill { font-size: 12px; padding: 5px 11px; border: 1px solid var(--accent); border-radius: 4px; background: var(--bg-alt); color: var(--fg); }
      .win-burst { padding: 4px 9px; border-radius: 4px; background: var(--accent); color: #fff; animation: coinPop .4s var(--ease); }
      .sb-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 900px) { .sb-grid { grid-template-columns: 1.55fr 1fr; } }
      .match-card, .slip-card { padding: 15px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; }
      .clock-pill { padding: 3px 9px; border-radius: 4px; border: 1px solid var(--rule-strong); background: var(--bg); color: var(--fg-soft); }
      .scoreboard { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center; }
      .team-name { font-size: 15.5px; font-weight: 500; }
      .team-name.right { text-align: right; }
      .score-box { font-family: var(--mono); font-size: 19px; padding: 5px 12px; border-radius: 4px; background: var(--bg); border: 1px solid var(--rule-strong); }
      .pitch-bar { position: relative; height: 10px; border-radius: 99px; background: var(--rule); overflow: hidden; }
      .ball-dot { position: absolute; top: 1px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); animation: playBall 3s ease-in-out infinite; }
      .odds-wrap { position: relative; }
      .odds-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 100px), 1fr)); gap: 8px; }
      .odds-btn { padding: 9px 11px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; }
      .odds-btn.picked { border-color: var(--accent); background: var(--accent); color: #fff; }
      .odds-btn.f-up { animation: oddsUp .6s ease; }
      .odds-btn.f-dn { animation: oddsDown .6s ease; }
      .suspend-mask { position: absolute; inset: 0; border-radius: 4px; backdrop-filter: blur(3px); background: color-mix(in srgb, var(--bg) 82%, transparent); display: grid; place-items: center; font-family: var(--mono); font-size: 11px; color: #b45309; border: 1px solid #b45309; }
      .lbl { color: var(--fg-faint); letter-spacing: .06em; }
      .slip-target, .fld input { border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); }
      .slip-target { padding: 10px; }
      .muted, .fld { font-size: 12px; color: var(--fg-soft); }
      .fld input { height: 36px; padding: 0 10px; font-family: var(--mono); font-size: 13px; }
      .place-btn { height: 40px; border-radius: 4px; background: var(--fg); color: var(--bg); font-size: 13px; font-weight: 500; }
      .place-btn:hover { background: var(--accent); color: #fff; }
      .ticket-row { padding: 7px 0; border-bottom: 1px dashed var(--rule); font-size: 12.5px; }
      .b-status { padding: 2px 7px; border: 1px solid var(--rule-strong); border-radius: 4px; }
      @media (max-width: 480px) { .match-card, .slip-card { padding: 12px; } .team-name { font-size: 13.5px; } .score-box { font-size: 15px; padding: 4px 8px; } .odds-row { grid-template-columns: 1fr; } }
    `,
  ],
})
export class AppSportsComponent implements OnInit, OnDestroy {
  protected readonly viewMode = signal<'play' | 'admin'>('play');
  protected readonly sportFilter = signal<SportKind>('ALL');
  protected readonly coins = signal(1000);
  protected readonly stakeInput = signal(100);
  protected readonly betError = signal('');
  protected readonly betSuccess = signal('');
  protected readonly adminMsg = signal('');
  protected readonly lastPayout = signal(0);

  protected readonly matches = signal<MatchFixture[]>([
    {
      id: 'm1', sport: 'SOCCER', league: 'City League', venue: 'North Field',
      periodLabel: '2nd Half', secondsElapsed: 3812, teamA: 'Blue Strikers', teamB: 'Red United',
      scoreA: 2, scoreB: 1, oddsA: 1.85, oddsDraw: 3.1, oddsB: 2.35, status: 'LIVE',
    },
    {
      id: 'm2', sport: 'BASEBALL', league: 'Summer Series', venue: 'Harbor Park',
      periodLabel: '6th Inning', secondsElapsed: 2440, teamA: 'City Sluggers', teamB: 'Metro Sox',
      scoreA: 4, scoreB: 4, oddsA: 2.05, oddsDraw: null, oddsB: 2.15, status: 'LIVE',
    },
    {
      id: 'm3', sport: 'BASKETBALL', league: 'Metro Hoops', venue: 'Main Court',
      periodLabel: 'Q3', secondsElapsed: 1925, teamA: 'Hoops Kings', teamB: 'Sky Hawks',
      scoreA: 68, scoreB: 64, oddsA: 1.75, oddsDraw: null, oddsB: 2.4, status: 'LIVE',
    },
  ]);

  protected readonly selection = signal<{ matchId: string; side: PickSide } | null>({ matchId: 'm1', side: 'A' });
  protected readonly bets = signal<PlacedBet[]>([]);

  protected readonly filteredMatches = computed(() => {
    const f = this.sportFilter();
    return f === 'ALL' ? this.matches() : this.matches().filter((m) => m.sport === f);
  });

  protected readonly selectedBetTarget = computed(() => {
    const sel = this.selection();
    if (!sel) return null;
    const match = this.matches().find((m) => m.id === sel.matchId);
    if (!match) return null;
    const odds = sel.side === 'A' ? match.oddsA : sel.side === 'B' ? match.oddsB : (match.oddsDraw ?? 3.0);
    const pickLabel = sel.side === 'A' ? match.teamA : sel.side === 'B' ? match.teamB : 'Draw';
    return { match, side: sel.side, odds, pickLabel };
  });

  protected readonly potentialWin = computed(() => {
    const t = this.selectedBetTarget();
    const s = Number(this.stakeInput()) || 0;
    return t && s > 0 ? Math.round(s * t.odds) : 0;
  });

  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.timer = setInterval(() => {
      this.matches.update((list) =>
        list.map((m) => (m.status === 'LIVE' ? { ...m, secondsElapsed: m.secondsElapsed + 1 } : m)),
      );
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timer !== null) clearInterval(this.timer);
  }

  protected formatClock(sec: number): string {
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  protected setFilter(f: string): void {
    this.sportFilter.set(f as SportKind);
  }

  protected isPicked(matchId: string, side: PickSide): boolean {
    const sel = this.selection();
    return sel?.matchId === matchId && sel.side === side;
  }

  protected selectOdds(matchId: string, side: PickSide): void {
    this.selection.set({ matchId, side });
    this.betError.set('');
    this.betSuccess.set('');
  }

  protected onStakeChange(e: Event): void {
    this.stakeInput.set(Number((e.target as HTMLInputElement).value));
    this.betError.set('');
  }

  protected addFreeCoins(): void {
    this.coins.update((c) => c + 500);
    this.betError.set('');
  }

  protected placeBet(): void {
    this.betError.set('');
    this.betSuccess.set('');
    const target = this.selectedBetTarget();
    if (!target) {
      this.betError.set('Pick a team from a live match first.');
      return;
    }
    if (target.match.status !== 'LIVE') {
      this.betError.set(target.match.status === 'PAUSED' ? 'Match betting is paused right now.' : 'This match has already finished.');
      return;
    }
    const stake = this.stakeInput();
    if (!Number.isFinite(stake) || !Number.isInteger(stake) || stake < 10) {
      this.betError.set('Minimum coin stake is 10 whole coins.');
      return;
    }
    if (stake > this.coins()) {
      this.betError.set(`Not enough coins (${this.coins()} available). Click +500 Free Coins.`);
      return;
    }
    const potential = Math.round(stake * target.odds);
    this.coins.update((c) => c - stake);
    this.bets.update((list) => [
      { id: `B-${Date.now()}-${list.length}`, matchId: target.match.id, pickSide: target.side, pickText: target.pickLabel, odds: target.odds, stake, potential, status: 'ACTIVE' },
      ...list,
    ]);
    this.betSuccess.set(`Placed ${stake} coins on ${target.pickLabel}.`);
  }

  protected simulatePlayEvent(matchId: string): void {
    this.matches.update((list) =>
      list.map((m) => {
        if (m.id !== matchId || m.status !== 'LIVE') return m;
        const inc = m.sport === 'BASKETBALL' ? 2 : 1;
        const sideA = Math.random() > 0.48;
        const nA = Number(Math.max(1.15, m.oddsA + (sideA ? -0.1 : 0.1)).toFixed(2));
        const nB = Number(Math.max(1.15, m.oddsB + (sideA ? 0.1 : -0.1)).toFixed(2));
        return { ...m, scoreA: sideA ? m.scoreA + inc : m.scoreA, scoreB: sideA ? m.scoreB : m.scoreB + inc, oddsA: nA, oddsB: nB, flashA: sideA ? 'down' : 'up', flashB: sideA ? 'up' : 'down' };
      }),
    );
    setTimeout(() => this.clearFlash(matchId), 650);
  }

  protected finishMatch(matchId: string): void {
    const match = this.matches().find((m) => m.id === matchId);
    if (!match || match.status !== 'LIVE') return;
    let sA = match.scoreA;
    const sB = match.scoreB;
    if (match.sport !== 'SOCCER' && sA === sB) sA += 1;
    const winnerSide: PickSide = sA > sB ? 'A' : sB > sA ? 'B' : 'DRAW';
    const winnerLabel = winnerSide === 'A' ? match.teamA : winnerSide === 'B' ? match.teamB : 'Draw';
    this.matches.update((list) => list.map((m) => (m.id === matchId ? { ...m, scoreA: sA, scoreB: sB, status: 'FINAL' } : m)));

    let totalWon = 0;
    this.bets.update((list) =>
      list.map((b) => {
        if (b.matchId !== matchId || b.status !== 'ACTIVE') return b;
        const won = b.pickSide === winnerSide;
        if (won) totalWon += b.potential;
        return { ...b, status: won ? 'WON' : 'LOST' };
      }),
    );
    if (totalWon > 0) {
      this.coins.update((c) => c + totalWon);
      this.lastPayout.set(totalWon);
      setTimeout(() => this.lastPayout.set(0), 3000);
    }
    this.betSuccess.set(totalWon > 0 ? `${winnerLabel} wins (${sA}-${sB}) · Paid +${totalWon} Coins!` : `${winnerLabel} wins (${sA}-${sB}).`);
  }

  protected rematch(matchId: string): void {
    this.matches.update((list) => list.map((m) => (m.id === matchId ? { ...m, scoreA: 0, scoreB: 0, secondsElapsed: 60, status: 'LIVE' } : m)));
  }

  protected toggleLockMatch(matchId: string): void {
    this.adminMsg.set('');
    this.matches.update((list) =>
      list.map((m) => (m.id !== matchId || m.status === 'FINAL' ? m : { ...m, status: m.status === 'PAUSED' ? 'LIVE' : 'PAUSED' })),
    );
  }

  protected nudgeOdds(matchId: string, side: 'A' | 'B', delta: number): void {
    this.adminMsg.set('');
    const target = this.matches().find((m) => m.id === matchId);
    if (!target) return;
    const next = Number(((side === 'A' ? target.oddsA : target.oddsB) + delta).toFixed(2));
    if (next < 1.1 || next > 10) {
      this.adminMsg.set('Odds must stay between 1.10x and 10.00x.');
      return;
    }
    this.matches.update((list) =>
      list.map((m) =>
        m.id === matchId
          ? { ...m, oddsA: side === 'A' ? next : m.oddsA, oddsB: side === 'B' ? next : m.oddsB, flashA: side === 'A' ? (delta > 0 ? 'up' : 'down') : m.flashA, flashB: side === 'B' ? (delta > 0 ? 'up' : 'down') : m.flashB }
          : m,
      ),
    );
    setTimeout(() => this.clearFlash(matchId), 650);
  }

  private clearFlash(matchId: string): void {
    this.matches.update((list) => list.map((m) => (m.id === matchId ? { ...m, flashA: null, flashB: null } : m)));
  }
}
