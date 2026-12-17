from odoo import api, fields, models


class PosVoidReason(models.Model):
    _name = "pos.void.reason"
    _description = "POS Void Reason"
    _order = "sequence, name"

    name = fields.Char(string="Reason", required=True)
    sequence = fields.Integer(string="Sequence", default=10)
    active = fields.Boolean(string="Active", default=True)


class PosVoidedOrder(models.Model):
    _name = "pos.voided.order"
    _description = "POS Voided Order Line"
    _order = "date desc, id desc"

    reason = fields.Char(string="Reason", required=True, index=True)
    order_ref = fields.Char(string="Order ID", index=True)
    date = fields.Datetime(
        string="Date",
        default=fields.Datetime.now,
        required=True,
        index=True,
    )
    cashier_name = fields.Char(string="Cashier", index=True)
    user_id = fields.Many2one(
        comodel_name="res.users",
        string="Logged-in User",
        default=lambda self: self.env.user,
    )
    product_id = fields.Many2one(
        comodel_name="product.product",
        string="Product",
        required=True,
        index=True,
    )
    unit_price = fields.Float(string="Unit Price", digits="Product Price")
    quantity = fields.Float(string="Quantity", digits="Product Unit of Measure")
    amount_total = fields.Float(
        string="Total",
        compute="_compute_amount_total",
        store=True,
        digits="Product Price",
    )
    pos_config_id = fields.Many2one(
        comodel_name="pos.config",
        string="Point of Sale",
        index=True,
    )
    session_id = fields.Many2one(
        comodel_name="pos.session",
        string="Session",
        index=True,
    )
    company_id = fields.Many2one(
        comodel_name="res.company",
        string="Company",
        default=lambda self: self.env.company,
    )

    @api.depends("unit_price", "quantity")
    def _compute_amount_total(self):
        for rec in self:
            rec.amount_total = rec.unit_price * rec.quantity
