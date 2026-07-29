# Backend Fix Required for User Login Issue

## Problem
When admin adds a new user, the user is created but cannot login because the `active` field is not being set properly in the database.

## Solution
You need to update your Laravel backend to accept and handle the `active` field when creating users.

## Required Backend Changes

### 1. Update User Controller (app/Http/Controllers/Setup/UserRoleController.php or similar)

Find the `store()` or `createUser()` method that handles user creation and update it:

```php
public function store(Request $request)
{
    $validated = $request->validate([
        'name' => 'required|string|max:255',
        'email' => 'required|email|unique:users,email',
        'role_id' => 'required|exists:roles,id',
        'password' => 'nullable|string|min:6',
        'active' => 'sometimes|boolean', // ADD THIS LINE
    ]);

    // Set active to true by default if not provided
    $validated['active'] = $request->has('active') ? (bool) $request->active : true;

    // Hash password if provided
    if (isset($validated['password'])) {
        $validated['password'] = Hash::make($validated['password']);
    }

    $user = User::create($validated);

    return response()->json([
        'success' => true,
        'data' => $user,
        'message' => 'User created successfully'
    ]);
}
```

### 2. Update User Model (app/Models/User.php)

Make sure the `active` field is in the `$fillable` array:

```php
protected $fillable = [
    'name',
    'email',
    'password',
    'role_id',
    'active', // ADD THIS LINE
    'phone',
    'email_verified_at',
    'remember_token',
];
```

### 3. Alternative: Update User Migration (if needed)

If the `active` column doesn't exist, add it to your users table migration:

```php
Schema::create('users', function (Blueprint $table) {
    $table->id();
    $table->foreignId('role_id')->constrained()->cascadeOnDelete();
    $table->string('name');
    $table->string('email')->unique();
    $table->timestamp('email_verified_at')->nullable();
    $table->string('password');
    $table->string('phone')->nullable();
    $table->boolean('active')->default(1); // ADD THIS LINE
    $table->rememberToken();
    $table->timestamps();
});
```

### 4. Run Migration (if you added the column)

```bash
php artisan migrate
```

## What the Frontend Now Sends

After my frontend changes, when an admin adds a new user, the frontend sends:

```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "role_id": 2,
    "password": "password123",
    "active": true
}
```

## Verification

After making these backend changes:

1. Add a new user from the admin panel
2. Check the database - the `active` column should be `1`
3. Try to login with the new user credentials
4. Login should work successfully

## Current Database Structure (from vc2.sql)

Your users table already has the `active` column:
```sql
CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `role_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `active` tinyint(1) DEFAULT 1, -- This column exists
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
)
```

## Summary

The frontend is now sending `active: true` when creating users. You just need to update your Laravel backend to:
1. Accept the `active` field in the validation
2. Save it to the database when creating users
3. Ensure it defaults to `true` if not provided

Once you make these backend changes, new users will be able to login immediately after being added by the admin.