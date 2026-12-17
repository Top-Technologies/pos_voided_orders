/** @odoo-module */

import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";
import { VoidReasonPopup } from "@pos_voided_orders/js/void_reason_popup";

const FALLBACK_REASONS = [
    "Wrong product",
    "Customer changed mind",
    "Wrong quantity",
    "Duplicate entry",
    "Out of stock",
];

patch(ProductScreen.prototype, {
    async _loadVoidReasons() {
        try {
            const records = await this.env.services.orm.searchRead(
                "pos.void.reason",
                [["active", "=", true]],
                ["name"],
                { order: "sequence asc, name asc" }
            );
            const names = records.map((r) => r.name).filter(Boolean);
            return names.length ? names : FALLBACK_REASONS;
        } catch (err) {
            console.warn("Could not load POS void reasons, using fallback list:", err);
            return FALLBACK_REASONS;
        }
    },

    _askVoidReason(productName, qty, reasons) {
        return new Promise((resolve) => {
            let settled = false;
            const finish = (value) => {
                if (!settled) {
                    settled = true;
                    resolve(value);
                }
            };
            this.env.services.dialog.add(
                VoidReasonPopup,
                {
                    title: _t("Void Reason"),
                    productName,
                    qty,
                    reasons,
                    getPayload: (reason) => finish(reason),
                },
                {
                    onClose: () => finish(null),
                }
            );
        });
    },

    async onNumpadClick(buttonValue) {
        if (buttonValue === "Backspace") {
            if (this._voidPopupOpen) {
                return;
            }

            const order = this.currentOrder || this.pos.get_order();
            const line = order?.get_selected_orderline();
            const isQtyMode = !this.pos.numpadMode || this.pos.numpadMode === "quantity";

            if (line && isQtyMode) {
                const currentQty = line.get_quantity();
                const buffer = this.numberBuffer.get();
                const bufferStr = buffer === null || buffer === undefined ? "" : String(buffer);

                // Prompt only when Backspace clears/removes a positive-quantity line
                // (avoids interrupting multi-digit typo edits like "25" -> "2").
                const willZeroOrRemove =
                    currentQty > 0 &&
                    (bufferStr === "" || bufferStr === "0" || bufferStr.length === 1);

                if (willZeroOrRemove) {
                    this._voidPopupOpen = true;
                    try {
                        const product = line.get_product();
                        const reasons = await this._loadVoidReasons();
                        const reason = await this._askVoidReason(
                            product?.display_name || product?.name || "",
                            currentQty,
                            reasons
                        );

                        if (!reason) {
                            // User cancelled or closed the dialog: keep the line intact.
                            return;
                        }

                        const rawRef = order.pos_reference || order.name || "";
                        const orderRef = rawRef.replace(/^Order\s+/i, "");
                        const cashier = this.pos.get_cashier
                            ? this.pos.get_cashier()
                            : this.pos.cashier || this.pos.user;
                        const session = this.pos.session || this.pos.pos_session;

                        await this.env.services.orm.create("pos.voided.order", [
                            {
                                reason,
                                order_ref: orderRef,
                                cashier_name: cashier?.name || this.pos.user?.name || "",
                                product_id: product?.id || false,
                                unit_price: line.get_unit_price() || 0.0,
                                quantity: currentQty,
                                pos_config_id: this.pos.config?.id || false,
                                session_id: typeof session?.id === "number" ? session.id : false,
                            },
                        ]);
                    } catch (err) {
                        console.error("Failed to record voided POS order line:", err);
                        this.env.services.notification.add(
                            _t("Could not save the voided order record. Line was not removed."),
                            { type: "danger" }
                        );
                        return;
                    } finally {
                        this._voidPopupOpen = false;
                    }
                }
            }
        }

        return super.onNumpadClick(buttonValue);
    },
});
