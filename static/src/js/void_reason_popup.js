/** @odoo-module */

import { Component, useState } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";
import { _t } from "@web/core/l10n/translation";

export class VoidReasonPopup extends Component {
    static template = "pos_voided_orders.VoidReasonPopup";
    static components = { Dialog };
    static props = {
        title: { type: String, optional: true },
        productName: { type: String, optional: true },
        qty: { type: Number, optional: true },
        reasons: { type: Array, optional: true },
        getPayload: Function,
        close: Function,
    };

    setup() {
        const reasons = this.props.reasons || [];
        this.state = useState({
            selectedReason: reasons.length ? reasons[0] : "",
            customReason: "",
            error: "",
        });
    }

    selectReason(reason) {
        this.state.selectedReason = reason;
        this.state.customReason = "";
        this.state.error = "";
    }

    onCustomReasonInput(ev) {
        this.state.customReason = ev.target.value;
        if (this.state.customReason.trim()) {
            this.state.selectedReason = "";
        }
        this.state.error = "";
    }

    onKeydown(ev) {
        if (ev.key === "Enter") {
            ev.preventDefault();
            this.confirm();
        }
    }

    confirm() {
        const finalReason = (this.state.customReason || this.state.selectedReason || "").trim();
        if (!finalReason) {
            this.state.error = _t("Please select or enter a void reason.");
            return;
        }
        this.props.getPayload(finalReason);
        this.props.close();
    }

    cancel() {
        this.props.close();
    }
}
