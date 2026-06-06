RETAIL_METADATA = {

    "CustomerID": {
        "description":
            "Unique customer identifier",

        "business_rules": [
            "Exclude NULL values for customer analytics"
        ]
    },

    "Quantity": {
        "description":
            "Number of items purchased",

        "business_rules": [
            "Negative values indicate returns"
        ]
    },

    "InvoiceDate": {
        "description":
            "Transaction timestamp"
    },

    "Country": {
        "description":
            "Country of customer purchase"
    }
}