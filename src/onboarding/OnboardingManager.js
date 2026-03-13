const OnboardingEventType = require("./OnboardingEventType");
const OnboardingSession = require("./OnboardingSession");

class OnboardingManager {
    constructor(server) {
        this.server = server;
        this.sessions = new Map();
    }
    isEligible(player) {
        return !!(
            player &&
            player.socket &&
            !player.socket.isBotSocket &&
            !player.socket.isOnboardingBotSocket &&
            !player.isMinion &&
            !player.isMi
        );
    }
    setEnabled(player, enabled) {
        if (!this.isEligible(player)) return;
        player.wantsOnboarding = !!enabled;
        if (!enabled) this.disable(player);
    }
    disable(player) {
        const session = this.sessions.get(player.pID);
        if (!session) {
            player.onboardingLocked = false;
            return;
        }
        session.dispose();
    }
    onPlayerSpawn(player) {
        if (!this.isEligible(player)) return;
        let session = this.sessions.get(player.pID);
        if (!session && player.wantsOnboarding) {
            session = new OnboardingSession(this.server, player, this);
            this.sessions.set(player.pID, session);
            session.start();
            return;
        }
        if (session) {
            session.handle({ type: OnboardingEventType.SPAWN });
        }
    }
    onPlayerEat(player, preyCell) {
        const session = this.sessions.get(player.pID);
        if (!session) return;
        session.handle({
            type: OnboardingEventType.EAT,
            preyOwner: preyCell ? preyCell.owner : null
        });
    }
    onVirusHit(player) {
        const session = this.sessions.get(player.pID);
        if (!session) return;
        session.handle({ type: OnboardingEventType.VIRUS });
    }
    onAcknowledge(player) {
        const session = this.sessions.get(player.pID);
        if (!session) return;
        session.acknowledge();
    }
    onTick() {
        for (const [playerId, session] of Array.from(this.sessions.entries())) {
            const player = session.player;
            if (!player || player.isRemoved || !player.socket || !player.socket.isConnected) {
                session.dispose();
                this.sessions.delete(playerId);
                continue;
            }
            const totalMass = player.cells.reduce((sum, cell) => sum + cell._mass, 0);
            session.handle({
                type: OnboardingEventType.MASS,
                totalMass
            });
        }
    }
    removeSession(playerId) {
        this.sessions.delete(playerId);
    }
    isPlayerBlocked(playerId) {
        const session = this.sessions.get(playerId);
        return !!(session && session.isBlocking());
    }
}

module.exports = OnboardingManager;
