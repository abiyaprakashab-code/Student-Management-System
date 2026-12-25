
const API_URL = "/api/students";

const studentForm = document.getElementById("studentForm");
const studentTableBody = document.getElementById("studentTableBody");
const message = document.getElementById("message");
const searchInput = document.getElementById("searchInput");
const studentId = document.getElementById("studentId");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const courseInput = document.getElementById("course");
const departmentInput = document.getElementById("department");
const phoneInput = document.getElementById("phone");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");

// Display messages
function showMessage(text, success = true) {
    message.textContent = text;
    message.style.display = "block";
    message.style.padding = "12px 16px";
    message.style.marginTop = "15px";
    message.style.borderRadius = "8px";
    message.style.fontWeight = "600";

    if (success) {
        message.style.backgroundColor = "#dcfce7";
        message.style.color = "#166534";
        message.style.border = "1px solid #86efac";
    } else {
        message.style.backgroundColor = "#fee2e2";
        message.style.color = "#991b1b";
        message.style.border = "1px solid #fca5a5";
    }
}
function updateDashboard(students) {
    document.getElementById("totalStudents").textContent =
        students.length;

    const courses = new Set(
        students.map(student => student.course)
    );

    const departments = new Set(
        students.map(student => student.department)
    );

    document.getElementById("totalCourses").textContent =
        courses.size;

    document.getElementById("totalDepartments").textContent =
        departments.size;
}
function populateFilters(students) {
    const departmentFilter = document.getElementById("departmentFilter");
    const courseFilter = document.getElementById("courseFilter");

    const selectedDepartment = departmentFilter.value;
    const selectedCourse = courseFilter.value;

    const departments = [...new Set(
        students.map(student => student.department).filter(Boolean)
    )];

    const courses = [...new Set(
        students.map(student => student.course).filter(Boolean)
    )];

    departmentFilter.innerHTML = '<option value="">All Departments</option>';
    courseFilter.innerHTML = '<option value="">All Courses</option>';

    departments.forEach(department => {
        departmentFilter.add(new Option(department, department));
    });

    courses.forEach(course => {
        courseFilter.add(new Option(course, course));
    });

    departmentFilter.value = selectedDepartment;
    courseFilter.value = selectedCourse;
}
function renderDepartmentChart(students) {
    const chart = document.getElementById("departmentChart");

    chart.innerHTML = "";

    if (students.length === 0) {
        chart.textContent = "No student records available.";
        return;
    }

    const departmentCounts = {};

    students.forEach(student => {
        const department = student.department || "Unknown";

        departmentCounts[department] =
            (departmentCounts[department] || 0) + 1;
    });

    const maxCount = Math.max(...Object.values(departmentCounts));

    Object.entries(departmentCounts).forEach(([department, count]) => {
        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("div");
        label.className = "chart-label";

        const name = document.createElement("span");
        name.textContent = department;

        const total = document.createElement("span");
        total.textContent = count + " student(s)";

        label.appendChild(name);
        label.appendChild(total);

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        const fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = (count / maxCount * 100) + "%";

        bar.appendChild(fill);
        row.appendChild(label);
        row.appendChild(bar);

        chart.appendChild(row);
    });
}
// Load all students
async function loadStudents() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load students");
        }

        const students = await response.json();
        populateFilters(students);
        updateDashboard(students);
        renderDepartmentChart(students);

        studentTableBody.innerHTML = "";

        students.forEach(student => {
            const row = document.createElement("tr");

            const values = [
                student.id,
                student.name,
                student.email,
                student.course,
                student.department,
                student.phone
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);
            });

            const actions = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.className = "edit-btn";
            editButton.addEventListener("click", () => editStudent(student));

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-btn";
            deleteButton.addEventListener("click", () => deleteStudent(student.id));

            actions.appendChild(editButton);
            actions.appendChild(deleteButton);
            row.appendChild(actions);

            studentTableBody.appendChild(row);
        });

    } catch (error) {
        showMessage(error.message, false);
    }
}

// Add or update a student

// Add or update a student with validation
studentForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const student = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        course: courseInput.value.trim(),
        department: departmentInput.value.trim(),
        phone: phoneInput.value.trim()
    };

    const id = studentId.value;

    // Check empty fields
    if (
        !student.name ||
        !student.email ||
        !student.course ||
        !student.department ||
        !student.phone
    ) {
        showMessage("Please fill in all fields.", false);
        return;
    }

    // Validate student name
    const namePattern = /^[A-Za-z][A-Za-z .'-]*$/;

    if (!namePattern.test(student.name)) {
        showMessage("Name should contain letters only.", false);
        return;
    }

    // Validate email
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(student.email)) {
        showMessage("Please enter a valid email address.", false);
        return;
    }

    // Validate phone number
    const phonePattern = /^[0-9]{10}$/;

    if (!phonePattern.test(student.phone)) {
        showMessage("Phone number must contain exactly 10 digits.", false);
        return;
    }

    try {
        // Check for duplicate email
        const studentsResponse = await fetch(API_URL);

        if (!studentsResponse.ok) {
            throw new Error("Unable to check existing students.");
        }

        const existingStudents = await studentsResponse.json();

        const duplicateEmail = existingStudents.some(existingStudent =>
            existingStudent.email.toLowerCase() === student.email.toLowerCase() &&
            String(existingStudent.id) !== String(id)
        );

        if (duplicateEmail) {
            showMessage("This email address is already registered.", false);
            return;
        }

        // Save student
        const response = await fetch(
            id ? `${API_URL}/${id}` : API_URL,
            {
                method: id ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(student)
            }
        );

        if (!response.ok) {
            throw new Error("Unable to save student.");
        }

        showMessage(
            id ? "Student updated successfully!" : "Student added successfully!"
        );

        studentForm.reset();
        resetForm();
        loadStudents();

    } catch (error) {
        showMessage(error.message, false);
    }
});



// Edit student
function editStudent(student) {
    studentId.value = student.id;
    nameInput.value = student.name;
    emailInput.value = student.email;
    courseInput.value = student.course;
    departmentInput.value = student.department;
    phoneInput.value = student.phone;

    formTitle.textContent = "Edit Student";
    submitBtn.textContent = "Update Student";
    cancelBtn.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Reset form
function resetForm() {
    studentId.value = "";
    formTitle.textContent = "Add New Student";
    submitBtn.textContent = "Add Student";
    cancelBtn.hidden = true;
}

// Cancel editing
cancelBtn.addEventListener("click", function() {
    studentForm.reset();
    resetForm();
    showMessage("");
});

// Delete student
async function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete student");
        }

        showMessage("Student deleted successfully!");
        loadStudents();

    } catch (error) {
        showMessage(error.message, false);
    }
}

// Load records when website opens
loadStudents();
function applyFilters() {
    const searchText = searchInput.value.toLowerCase();
    const selectedDepartment =
        document.getElementById("departmentFilter").value;
    const selectedCourse =
        document.getElementById("courseFilter").value;

    const rows = studentTableBody.querySelectorAll("tr");

    rows.forEach(row => {
        const rowText = row.textContent.toLowerCase();
        const department = row.cells[4].textContent;
        const course = row.cells[3].textContent;

        const matchesSearch = rowText.includes(searchText);
        const matchesDepartment =
            !selectedDepartment || department === selectedDepartment;
        const matchesCourse =
            !selectedCourse || course === selectedCourse;

        row.style.display =
            matchesSearch && matchesDepartment && matchesCourse ? "" : "none";
    });
}

searchInput.addEventListener("input", applyFilters);

document.getElementById("departmentFilter")
    .addEventListener("change", applyFilters);

document.getElementById("courseFilter")
    .addEventListener("change", applyFilters);