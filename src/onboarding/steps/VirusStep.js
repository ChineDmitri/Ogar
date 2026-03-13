const OnboardingStep = require("../OnboardingStep");
const EventType = require("../OnboardingEventType");

class VirusStep extends OnboardingStep {
    prepareScene() {
        this.session.clearGuideFoods();
        this.session.releaseBot();
        this.session.ensureVirus();
    }
    buildBlockingState() {
        const virusId = this.session.getVirusCellId();
        return this.session.createModalState(
            "Virus",
            "Ce virus te fragmente en plusieurs cellules si tu l'avales quand tu es assez grand.",
            {
                player: true,
                targets: virusId ? [{ id: virusId, role: "virus" }] : []
            }
        );
    }
    buildObjectiveState() {
        const virusId = this.session.getVirusCellId();
        return this.session.createObjectiveState(
            "Objectif",
            "Mange le virus pour voir l'effet de fragmentation.",
            {
                player: true,
                targets: virusId ? [{ id: virusId, role: "virus" }] : []
            }
        );
    }
    handle(event) {
        if (event.type === EventType.SPAWN) {
            this.onSpawn();
            return;
        }
        if (!this.active || event.type !== EventType.VIRUS) return;
        this.session.detachVirus();
        this.complete();
    }
}

module.exports = VirusStep;
