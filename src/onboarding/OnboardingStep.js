class OnboardingStep {
    constructor(session, next = null) {
        this.session = session;
        this.next = next;
        this.awaitingAck = false;
        this.active = false;
    }
    enter() {
        this.prepareScene();
        this.awaitingAck = true;
        this.active = false;
        this.session.setPlayerLocked(true);
        const blockingState = this.buildBlockingState();
        if (blockingState) this.session.sendUiState(blockingState);
    }
    prepareScene() {}
    buildBlockingState() {
        return null;
    }
    buildObjectiveState() {
        return null;
    }
    handle(/* event */) {}
    handleActive(/* event */) {}
    onSpawn() {
        this.prepareScene();
        if (this.awaitingAck) {
            const blockingState = this.buildBlockingState();
            if (blockingState) this.session.sendUiState(blockingState);
            return;
        }
        if (!this.active) return;
        const objectiveState = this.buildObjectiveState();
        if (objectiveState) this.session.sendUiState(objectiveState);
    }
    acknowledge() {
        if (!this.awaitingAck) return;
        this.awaitingAck = false;
        this.session.setPlayerLocked(false);
        const objectiveState = this.buildObjectiveState();
        if (!objectiveState) {
            this.afterAcknowledge();
            return;
        }
        this.active = true;
        this.session.sendUiState(objectiveState);
    }
    afterAcknowledge() {
        this.complete();
    }
    complete() {
        this.awaitingAck = false;
        this.active = false;
        this.session.setPlayerLocked(false);
        this.session.setStep(this.next);
    }
}

module.exports = OnboardingStep;
