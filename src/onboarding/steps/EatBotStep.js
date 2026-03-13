const OnboardingStep = require("../OnboardingStep");
const EventType = require("../OnboardingEventType");

class EatBotStep extends OnboardingStep {
    prepareScene() {
        this.session.clearGuideFoods();
        this.session.removeVirus();
        this.session.ensureBot();
    }
    buildBlockingState() {
        const botId = this.session.getBotCellId();
        return this.session.createModalState(
            "Manger un adversaire",
            "Ce bot d'entrainement est ton adversaire. Valide puis approche-toi et appuie sur Espace pour sauter sur lui.",
            {
                player: true,
                targets: botId ? [{ id: botId, role: "bot" }] : []
            },
            botId ? { arrowTargetId: botId } : {}
        );
    }
    buildObjectiveState() {
        const botId = this.session.getBotCellId();
        return this.session.createObjectiveState(
            "Objectif",
            "Mange le bot. L'overlay laisse visibles uniquement ta cellule et la cible.",
            {
                player: true,
                targets: botId ? [{ id: botId, role: "bot" }] : []
            },
            botId ? { arrowTargetId: botId } : {}
        );
    }
    handle(event) {
        if (event.type === EventType.SPAWN) {
            this.onSpawn();
            return;
        }
        if (!this.active || event.type !== EventType.EAT) return;
        if (event.preyOwner && event.preyOwner === this.session.tutorialBot) {
            this.session.detachBot();
            this.complete();
        }
    }
}

module.exports = EatBotStep;
