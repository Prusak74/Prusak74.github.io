
const productsList = document.getElementById("productsList");


const currency = new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN"
});

function money(value) {
    return currency.format(value);
}

function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function numberValue(value) {
    return Math.max(0, Number(value) || 0);
}

function addProduct(
    name = "",
    quantity = 1,
    price = 0,
    vat = 23
) {
    const row = document.createElement("tr");

    row.innerHTML = `
        <td class="position"></td>

        <td>
            <input class="product-name"
                   type="text"
                   placeholder="Nazwa">
        </td>

        <td>
            <input class="quantity"
                   type="number"
                   min="0"
                   step="1"
                   value="1">
        </td>

        <td>
            <input class="price"
                   type="number"
                   min="0"
                   step="0.1"
                   value="0">
        </td>

        <td>
            <select class="vat-select">
                <option value="23">23%</option>
                <option value="8">8%</option>
                <option value="5">5%</option>
                <option value="0">0%</option>
            </select>
        </td>

        <td class="calculated net">0,00 zł</td>
        <td class="calculated vat-amount">0,00 zł</td>
        <td class="calculated gross">0,00 zł</td>

        <td>
            <button type="button" class="remove-btn">
                ✕
            </button>
        </td>
    `;

    row.querySelector(".product-name").value = name;
    row.querySelector(".quantity").value = quantity;
    row.querySelector(".price").value = price;
    row.querySelector(".vat-select").value = vat;

    productsList.appendChild(row);

    calculateTotals();
}

function calculateRow(row) {

    const quantity = numberValue(
        row.querySelector(".quantity").value
    );

    const price = numberValue(
        row.querySelector(".price").value
    );

    const vatRate = Number(
        row.querySelector(".vat-select").value
    );

    const net = roundMoney(quantity * price);

    const vat = roundMoney(net * vatRate / 100);

    const gross = roundMoney(net + vat);

    row.querySelector(".net").textContent = money(net);
    row.querySelector(".vat-amount").textContent = money(vat);
    row.querySelector(".gross").textContent = money(gross);

    return {
        quantity,
        price,
        vatRate,
        net,
        vat,
        gross
    };
}

// Pobieranie danych wszystkich produktów

function getProducts() {

    const rows = productsList.querySelectorAll("tr");

    return Array.from(rows).map((row, index) => {

        const values = calculateRow(row);

        return {
            position: index + 1,
            name: row.querySelector(".product-name").value.trim(),
            ...values
        };

    });
}

function calculateTotals() {

    const products = getProducts();

    let net = 0;
    let vat = 0;
    let gross = 0;

    products.forEach(product => {
        net += product.net;
        vat += product.vat;
        gross += product.gross;
    });

    net = roundMoney(net);
    vat = roundMoney(vat);
    gross = roundMoney(gross);

    document.getElementById("totalNet").textContent =
        money(net);

    document.getElementById("totalVat").textContent =
        money(vat);

    document.getElementById("totalGross").textContent =
        money(gross);

    document.getElementById("productCount").textContent =
        `${products.length} produktów`;

    return { net, vat, gross };
}

productsList.addEventListener("input", function(event) {

    if (
        event.target.matches(
            ".product-name, .quantity, .price"
        )
    ) {
        calculateTotals();
    }

});

productsList.addEventListener("change", function(event) {

    if (event.target.matches(".vat-select")) {
        calculateTotals();
    }

});

productsList.addEventListener("click", function(event) {

    if (event.target.classList.contains("remove-btn")) {

        event.target.closest("tr").remove();

        calculateTotals();

    }

});


document.getElementById("addProduct").addEventListener(
    "click",
    function() {
        addProduct();
    }
);

function escapeXML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function xmlNumber(value) {
    return Number(value).toFixed(2);
}

function getValue(id) {
    return document.getElementById(id).value.trim();
}

function generateXML() {

    const products = getProducts();
    const totals = calculateTotals();

    const invoiceNumber = getValue("invoiceNumber");
    const invoiceDate = getValue("invoiceDate");
    const saleDate = getValue("saleDate");

    const sellerName = getValue("sellerName");
    const sellerAddress = getValue("sellerAddress");
    const sellerNip = getValue("sellerNip");

    const buyerName = getValue("buyerName");
    const buyerAddress = getValue("buyerAddress");
    const buyerNip = getValue("buyerNip");

    const paymentMethod = getValue("paymentMethod");
    const paymentDate = getValue("paymentDate");

    const productsXML = products.map(product => {

        return `
        <Product>
            <Position>${product.position}</Position>
            <Name>${escapeXML(product.name)}</Name>
            <Quantity>${xmlNumber(product.quantity)}</Quantity>
            <UnitPriceNet>${xmlNumber(product.price)}</UnitPriceNet>
            <VATRate>${product.vatRate}</VATRate>
            <NetValue>${xmlNumber(product.net)}</NetValue>
            <VATValue>${xmlNumber(product.vat)}</VATValue>
            <GrossValue>${xmlNumber(product.gross)}</GrossValue>
        </Product>`;

    }).join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>

<DemoInvoice xmlns="urn:example:demo-invoice">

    <DocumentType>DEMO</DocumentType>

    <InvoiceData>
        <InvoiceNumber>${escapeXML(invoiceNumber)}</InvoiceNumber>
        <IssueDate>${escapeXML(invoiceDate)}</IssueDate>
        <SaleDate>${escapeXML(saleDate)}</SaleDate>
    </InvoiceData>

    <Seller>
        <Name>${escapeXML(sellerName)}</Name>
        <Address>${escapeXML(sellerAddress)}</Address>
        <NIP>${escapeXML(sellerNip)}</NIP>
    </Seller>

    <Buyer>
        <Name>${escapeXML(buyerName)}</Name>
        <Address>${escapeXML(buyerAddress)}</Address>
        <NIP>${escapeXML(buyerNip)}</NIP>
    </Buyer>

    <Products>
        ${productsXML}
    </Products>

    <Summary>
        <TotalNet>${xmlNumber(totals.net)}</TotalNet>
        <TotalVAT>${xmlNumber(totals.vat)}</TotalVAT>
        <TotalGross>${xmlNumber(totals.gross)}</TotalGross>
    </Summary>

    <Payment>
        <Method>${escapeXML(paymentMethod)}</Method>
        <PaymentDate>${escapeXML(paymentDate)}</PaymentDate>
    </Payment>

</DemoInvoice>`;

    return xml;
}

document.getElementById("downloadXML").addEventListener(
    "click",
    function() {

        const xml = generateXML();

        const blob = new Blob(
            [xml],
            {
                type: "application/xml;charset=utf-8"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        const number = getValue("invoiceNumber")
            .replace(/[^a-zA-Z0-9_-]/g, "_");

        link.href = url;
        link.download = `faktura_demo_${number || "plik"}.xml`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }
);

// Ustawianie daty bieżącej
const today = new Date();

function dateToString(date) {

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");

}

document.getElementById("invoiceDate").value =
    dateToString(today);

document.getElementById("saleDate").value =
    dateToString(today);

const paymentDate = new Date(today);

paymentDate.setDate(paymentDate.getDate() + 14);

document.getElementById("paymentDate").value =
    dateToString(paymentDate);
