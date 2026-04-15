const expenseForm = document.getElementById('expense-form');
const expenseTable = document.getElementById('expense-table');
const categorySummary = document.getElementById('category-summary');
const suggestionList = document.getElementById('suggestion-list');
const budgetInput = document.getElementById('monthly-budget');
const saveBudgetButton = document.getElementById('save-budget');
const totalSpentEl = document.getElementById('total-spent');
const budgetValueEl = document.getElementById('budget-value');
const budgetRemainingEl = document.getElementById('budget-remaining');
const sharedShareEl = document.getElementById('shared-share');
const clearDataButton = document.getElementById('clear-data');
const chartCanvas = document.getElementById('spend-chart');
const ctx = chartCanvas.getContext('2d');

let expenses = [];
let budget = 0;

const categories = {
  mess: 'Mess',
  snacks: 'Snacks',
  rent: 'Rent',
  utilities: 'Utilities',
  travel: 'Travel',
  other: 'Other',
};

function formatCurrency(value) {
  return `₹${value.toFixed(2)}`;
}

function loadData() {
  const savedExpenses = localStorage.getItem('hostelExpenses');
  const savedBudget = localStorage.getItem('hostelBudget');
  expenses = savedExpenses ? JSON.parse(savedExpenses) : [];
  budget = savedBudget ? parseFloat(savedBudget) : 0;
  budgetInput.value = budget || '';
}

function saveData() {
  localStorage.setItem('hostelExpenses', JSON.stringify(expenses));
  localStorage.setItem('hostelBudget', budget);
}

function calculateTotals() {
  const totals = {
    total: 0,
    sharedSplit: 0,
    category: {},
  };

  Object.keys(categories).forEach((key) => {
    totals.category[key] = 0;
  });

  expenses.forEach((expense) => {
    totals.total += expense.amount;
    totals.category[expense.category] += expense.amount;
    if (expense.shared && expense.roommates > 1) {
      totals.sharedSplit += expense.amount / expense.roommates;
    }
  });

  const remaining = Math.max(budget - totals.total, 0);
  return {
    ...totals,
    remaining,
  };
}

function getSmartSuggestions(totals) {
  const suggestions = [];
  const total = totals.total;
  const category = totals.category;
  const remaining = totals.remaining;

  if (!budget) {
    suggestions.push('Set a monthly budget to get better recommendations and spending control.');
    suggestions.push('Start with a realistic amount based on your normal hostel costs like mess, rent, utilities, and snacks.');
    return suggestions;
  }

  if (total > budget) {
    suggestions.push('You are over budget. Review today’s expenses and cut back on discretionary items like snacks or travel.');
    if (category.mess > budget * 0.25) {
      suggestions.push('Mess spending is a major cost driver. Share meals or choose lower-cost options this month.');
    }
    if (category.utilities > budget * 0.15) {
      suggestions.push('Utility usage seems high. Turn off unused lights and devices to reduce the next bill.');
    }
  } else if (remaining <= budget * 0.1) {
    suggestions.push('You are very close to your budget. Avoid any extra spending unless essential.');
    if (category.snacks > total * 0.12) {
      suggestions.push('Snacks are squeezing your budget. Switch to cheaper snack choices or reduce frequency.');
    }
  } else if (remaining <= budget * 0.25) {
    suggestions.push('You are within budget, but still fairly tight. Look for small savings in utilities and mess costs.');
  } else if (remaining <= budget * 0.5) {
    suggestions.push('You are doing well. Keep tracking expenses and keep an eye on shared costs.');
  } else {
    suggestions.push('Excellent! You have healthy budget headroom. Consider saving the extra amount or investing it in a hostel emergency fund.');
  }

  if (category.mess > total * 0.4) {
    suggestions.push('Mess spending is high. Try sharing a meal or choosing lower-cost menu items.');
  }

  if (category.utilities > total * 0.18) {
    suggestions.push('Utility bills are a large share. Reduce power usage and unplug idle electronics when possible.');
  }

  if (category.snacks > total * 0.15) {
    suggestions.push('Snacks are taking up a lot of budget. Buy in bulk or prepare snacks at home.');
  }

  if (expenses.some((e) => e.shared && e.roommates > 1)) {
    suggestions.push('Shared bills are being split. Confirm roommate contributions and settle balances regularly.');
  }

  return [...new Set(suggestions)];
}

function drawChart(categoryTotals) {
  const values = Object.values(categoryTotals);
  const labels = Object.keys(categoryTotals).filter((key) => categoryTotals[key] > 0);
  const data = labels.map((key) => categoryTotals[key]);
  const colors = ['#2f6b9c', '#f48c06', '#1a936f', '#8a5dca', '#e66b6b', '#4c8a67'];

  const total = data.reduce((sum, amount) => sum + amount, 0);
  ctx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);

  if (!total) {
    ctx.fillStyle = '#d9dee7';
    ctx.font = '16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No spending data yet', chartCanvas.width / 2, chartCanvas.height / 2);
    return;
  }

  let startAngle = -0.5 * Math.PI;
  const radius = Math.min(chartCanvas.width, chartCanvas.height) / 2 - 20;
  const centerX = chartCanvas.width / 2;
  const centerY = chartCanvas.height / 2;

  data.forEach((amount, index) => {
    const sliceAngle = (amount / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();
    startAngle += sliceAngle;
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.55, 0, 2 * Math.PI);
  ctx.fillStyle = '#f4f7fb';
  ctx.fill();
  ctx.fillStyle = '#283042';
  ctx.textAlign = 'center';
  ctx.font = '16px Inter, sans-serif';
  ctx.fillText('Spending', centerX, centerY - 10);
  ctx.font = '14px Inter, sans-serif';
  ctx.fillText(formatCurrency(total), centerX, centerY + 12);
}

function render() {
  const totals = calculateTotals();
  totalSpentEl.textContent = formatCurrency(totals.total);
  budgetValueEl.textContent = formatCurrency(budget || 0);
  budgetRemainingEl.textContent = formatCurrency(totals.remaining);
  sharedShareEl.textContent = formatCurrency(totals.sharedSplit);

  if (budgetInput.value !== String(budget)) {
    budgetInput.value = budget || '';
  }

  categorySummary.innerHTML = Object.keys(categories)
    .map((key) => {
      const amount = totals.category[key];
      return `
        <div class="summary-item">
          <span>${categories[key]}</span>
          <strong>${formatCurrency(amount)}</strong>
        </div>
      `;
    })
    .join('');

  const suggestions = getSmartSuggestions(totals);
  suggestionList.innerHTML = suggestions.length
    ? `<ul>${suggestions.map((text) => `<li>${text}</li>`).join('')}</ul>`
    : '<p>No suggestions yet.</p>';

  expenseTable.innerHTML = expenses
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((expense) => {
      const share = expense.shared && expense.roommates > 1 ? formatCurrency(expense.amount / expense.roommates) : '—';
      return `
        <tr>
          <td>${expense.date}</td>
          <td>${categories[expense.category] || expense.category}</td>
          <td>${expense.description || '—'}</td>
          <td>${formatCurrency(expense.amount)}</td>
          <td>${expense.shared ? 'Yes' : 'No'}</td>
          <td>${share}</td>
        </tr>
      `;
    })
    .join('');

  drawChart(totals.category);
}

expenseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const newExpense = {
    category: document.getElementById('category').value,
    amount: parseFloat(document.getElementById('amount').value) || 0,
    date: document.getElementById('date').value,
    description: document.getElementById('description').value.trim(),
    shared: document.getElementById('shared').checked,
    roommates: parseInt(document.getElementById('roommates').value, 10) || 1,
  };

  if (!newExpense.date || newExpense.amount <= 0) {
    alert('Please provide a valid date and amount.');
    return;
  }

  expenses.push(newExpense);
  saveData();
  render();
  expenseForm.reset();
  document.getElementById('roommates').value = 2;
});

saveBudgetButton.addEventListener('click', () => {
  const value = parseFloat(budgetInput.value);
  if (isNaN(value) || value < 0) {
    alert('Please enter a valid budget amount.');
    return;
  }
  budget = value;
  saveData();
  render();
});

clearDataButton.addEventListener('click', () => {
  if (confirm('Clear all hostel expense data? This cannot be undone.')) {
    expenses = [];
    budget = 0;
    saveData();
    render();
  }
});

loadData();
render();
