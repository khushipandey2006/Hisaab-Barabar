const STORAGE_KEY = "moneyManagerTransactions";

const loadTransactions = () => {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
      return [];
    }

    const parsedData = JSON.parse(savedData);

    return Array.isArray(parsedData) ? parsedData : [];
  } catch (error) {
    return [];
  }
};

const transactions = loadTransactions();
let editingTransactionId = null;
const form = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transaction-list");

const totalIncomeElement = document.getElementById("total-income");
const totalExpensesElement = document.getElementById("total-expenses");
const balanceElement = document.getElementById("current-balance");

const emptyState = document.getElementById("empty-state");
const transactionTable = document.getElementById("transaction-table");
const errorMessage = document.getElementById("error-message");

const searchInput = document.getElementById("search-transaction");
const filterType = document.getElementById("filter-type");

const submitButton = document.getElementById("submit-button");
const cancelEditButton = document.getElementById("cancel-edit");

const categorySummary = document.getElementById("category-summary");
const expenseChartCanvas = document.getElementById("expense-chart");

let expenseChart = null;

const themeToggle = document.getElementById("theme-toggle");

const applyTheme = (theme) => {
    document.body.classList.toggle("dark-mode", theme === "dark");

    themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";

    themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

    localStorage.setItem("moneyManagerTheme", theme);
};

const savedTheme = localStorage.getItem("moneyManagerTheme") || "light";

applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
    const isDarkMode = document.body.classList.contains("dark-mode");

    applyTheme(isDarkMode ? "light" : "dark");
});

const saveTransactions = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    errorMessage.textContent =
      "Unable to save transactions in browser storage.";
  }
};

const createTransaction = (description, amount, type, category, date) => {
  return {
    id: Date.now(),
    description,
    amount: Number(amount),
    type,
    category,
    date,
  };
};

const calculateSummary = (transactionList) => {
  const summary = transactionList.reduce(
    (total, transaction) => {
      if (transaction.type === "income") {
        total.totalIncome += transaction.amount;
      } else if (transaction.type === "expense") {
        total.totalExpenses += transaction.amount;
      }

      return total;
    },
    {
      totalIncome: 0,
      totalExpenses: 0,
    },
  );

  summary.balance = summary.totalIncome - summary.totalExpenses;

  return summary;
};

const calculateCategoryExpenses = () => {
    const categoryExpenses = {};

    transactions.forEach((transaction) => {
        if (transaction.type === "expense") {
            if (!categoryExpenses[transaction.category]) {
                categoryExpenses[transaction.category] = 0;
            }

            categoryExpenses[transaction.category] += transaction.amount;
        }
    });

    return categoryExpenses;
};

const displayCategorySummary = () => {
    const categoryExpenses = calculateCategoryExpenses();

    categorySummary.innerHTML = "";

    const categories = Object.entries(categoryExpenses);

    if (categories.length === 0) {
        categorySummary.textContent = "No expense data available.";
        return;
    }

    categories.forEach(([category, amount]) => {
        const item = document.createElement("div");

        item.classList.add("category-item");

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("strong");
        value.textContent = formatCurrency(amount);

        item.appendChild(name);
        item.appendChild(value);

        categorySummary.appendChild(item);
    });
};

const displayExpenseChart = () => {
    const categoryExpenses = calculateCategoryExpenses();

    const categories = Object.keys(categoryExpenses);
    const amounts = Object.values(categoryExpenses);

    if (expenseChart) {
        expenseChart.destroy();
        expenseChart = null;
    }

    if (categories.length === 0) {
        return;
    }

    expenseChart = new Chart(expenseChartCanvas, {
        type: "doughnut",
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: [
                    "#16A34A",
                    "#3B82F6",
                    "#F59E0B",
                    "#A855F7",
                    "#EF4444",
                    "#06B6D4",
                    "#EC4899"
                ],
                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            return context.label + ": " + formatCurrency(context.raw);
                        }
                    }
                }
            }
        }
    });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

const updateSummary = () => {
  const summary = calculateSummary(transactions);

  totalIncomeElement.textContent = formatCurrency(summary.totalIncome);
  totalExpensesElement.textContent = formatCurrency(summary.totalExpenses);
  balanceElement.textContent = formatCurrency(summary.balance);
};

const getFilteredTransactions = () => {
  const searchText = searchInput.value.toLowerCase().trim();
  const selectedType = filterType.value;

  return transactions.filter((transaction) => {
    const matchesSearch = transaction.description
      .toLowerCase()
      .includes(searchText);

    const matchesType =
      selectedType === "all" || transaction.type === selectedType;

    return matchesSearch && matchesType;
  });
};

const deleteTransaction = (id) => {
  const index = transactions.findIndex((transaction) => transaction.id === id);

  if (index !== -1) {
    transactions.splice(index, 1);
    saveTransactions();
  }

  displayTransactions();
  updateSummary();
  displayCategorySummary();
  displayExpenseChart();
};

const displayTransactions = () => {
  transactionList.innerHTML = "";

  const filteredTransactions = getFilteredTransactions();

  if (filteredTransactions.length === 0) {
    emptyState.style.display = "block";
    transactionTable.style.display = "none";

    emptyState.textContent =
      transactions.length === 0
        ? "No transactions yet. Add your first transaction!"
        : "No matching transactions found.";

    return;
  }

  emptyState.style.display = "none";
  transactionTable.style.display = "table";

  filteredTransactions.forEach((transaction) => {
    const row = document.createElement("tr");

    const descriptionCell = document.createElement("td");
    const amountCell = document.createElement("td");
    const typeCell = document.createElement("td");
    const categoryCell = document.createElement("td");
    const dateCell = document.createElement("td");
    const actionCell = document.createElement("td");

    descriptionCell.textContent = transaction.description;
    amountCell.textContent = formatCurrency(transaction.amount);
    typeCell.textContent = transaction.type;
    typeCell.classList.add(transaction.type);
    categoryCell.textContent = transaction.category;
    dateCell.textContent = transaction.date;

    const editButton = document.createElement("button");

    editButton.textContent = "Edit";
    editButton.classList.add("edit-button");

    editButton.addEventListener("click", () => {
      editTransaction(transaction.id);
    });

    const deleteButton = document.createElement("button");

    deleteButton.textContent = "Delete";
    deleteButton.classList.add("delete-button");

    deleteButton.addEventListener("click", () => {
      deleteTransaction(transaction.id);
    });

    actionCell.appendChild(editButton);
    actionCell.appendChild(deleteButton);

    row.appendChild(descriptionCell);
    row.appendChild(amountCell);
    row.appendChild(typeCell);
    row.appendChild(categoryCell);
    row.appendChild(dateCell);
    row.appendChild(actionCell);

    transactionList.appendChild(row);
  });
};

const editTransaction = (id) => {
  const transaction = transactions.find((transaction) => transaction.id === id);

  if (!transaction) {
    return;
  }

  descriptionInput.value = transaction.description;
  amountInput.value = transaction.amount;
  typeInput.value = transaction.type;
  categoryInput.value = transaction.category;
  dateInput.value = transaction.date;

  editingTransactionId = id;
  submitButton.textContent = "Update Transaction";
  cancelEditButton.style.display = "inline-block";

  errorMessage.textContent = "";

  form.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
};

const cancelEdit = () => {
  editingTransactionId = null;
  form.reset();
  errorMessage.textContent = "";
  submitButton.textContent = "Add Transaction";
  cancelEditButton.style.display = "none";
};

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || !amountInput.value || !type || !category || !date) {
    errorMessage.textContent = "Please fill in all fields.";
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    errorMessage.textContent = "Please enter a valid positive amount.";
    return;
  }

  errorMessage.textContent = "";

  if (editingTransactionId !== null) {
    const index = transactions.findIndex(
      (transaction) => transaction.id === editingTransactionId,
    );

    if (index !== -1) {
      transactions[index] = {
        ...transactions[index],
        description,
        amount,
        type,
        category,
        date,
      };
    }

    editingTransactionId = null;
  } else {
    const transaction = createTransaction(
      description,
      amount,
      type,
      category,
      date,
    );

    transactions.push(transaction);
  }

  saveTransactions();
  displayTransactions();
  updateSummary();
  displayCategorySummary();
  displayExpenseChart();

  form.reset();
  submitButton.textContent = "Add Transaction";
  cancelEditButton.style.display = "none";
});

searchInput.addEventListener("input", displayTransactions);

filterType.addEventListener("change", displayTransactions);

cancelEditButton.addEventListener("click", cancelEdit);

displayTransactions();
updateSummary();
displayCategorySummary();
displayExpenseChart();
