{
    "name": "POS Voided Orders",
    "version": "18.0.1.0.0",
    "category": "Point of Sale",
    "summary": "Require a void reason when deleting lines with Backspace and log them in POS Reporting",
    "depends": ["point_of_sale"],
    "data": [
        "security/ir.model.access.csv",
        "data/pos_void_reason_data.xml",
        "views/pos_voided_order_views.xml",
    ],
    "assets": {
        "point_of_sale._assets_pos": [
            "pos_voided_orders/static/src/js/void_reason_popup.js",
            "pos_voided_orders/static/src/xml/void_reason_popup.xml",
            "pos_voided_orders/static/src/js/backspace_void_patch.js",
        ],
    },
    "installable": True,
    "application": False,
    "license": "LGPL-3",
}
