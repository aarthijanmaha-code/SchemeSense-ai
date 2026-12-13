import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { signToken, type AuthenticatedRequest } from '../middleware/auth';
import { repo } from '../utils/store';
import { isValidEmail, requireString } from '../validators/index';

export async function registerStudent(req: Request, res: Response) {
  try {
    const fullName = requireString(req.body.fullName, 2, 100);
    const email = requireString(req.body.email, 5, 120)?.toLowerCase();
    const password = requireString(req.body.password, 6, 100);

    if (!fullName || !email || !isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Provide a valid full name, email address, and password (min 6 characters).' });
    }

    const existing = await repo('users').findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await repo('users').create({
      fullName,
      email,
      passwordHash,
      role: 'student',
      onboardingCompleted: false,
      lastLoginAt: new Date().toISOString(),
    });

    const token = signToken({
      id: user._id,
      email: user.email,
      role: 'student',
      fullName: user.fullName,
    });

    return res.status(201).json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

export async function loginStudent(req: Request, res: Response) {
  try {
    const email = requireString(req.body.email, 5, 120)?.toLowerCase();
    const password = requireString(req.body.password, 1, 100);

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await repo('users').findOne({ email });
    if (!user || user.role !== 'student') {
      return res.status(401).json({ error: 'Invalid student email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid student email or password.' });
    }

    await repo('users').updateById(user._id, { lastLoginAt: new Date().toISOString() });

    const token = signToken({
      id: user._id,
      email: user.email,
      role: 'student',
      fullName: user.fullName,
    });

    return res.json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: Boolean(user.onboardingCompleted),
      },
    });
  } catch {
    return res.status(500).json({ error: 'Login failed.' });
  }
}

export async function demoStudentLogin(_req: Request, res: Response) {
  try {
    const user = await repo('users').findOne({ email: 'arjun.sharma@student.in', role: 'student' });
    if (!user) {
      return res.status(404).json({ error: 'Demo student profile is not initialized.' });
    }
    const token = signToken({
      id: user._id,
      email: user.email,
      role: 'student',
      fullName: user.fullName,
    });
    return res.json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: Boolean(user.onboardingCompleted),
      },
    });
  } catch {
    return res.status(500).json({ error: 'Unable to sign in to demo account.' });
  }
}

export async function getAdminBootstrapStatus(_req: Request, res: Response) {
  const adminCount = await repo('users').count({ role: 'admin' });
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  return res.json({
    adminConfigured: adminCount > 0 || envConfigured,
    requiresClaim: adminCount === 0 && !envConfigured,
  });
}

export async function claimFirstAdmin(req: Request, res: Response) {
  try {
    const adminCount = await repo('users').count({ role: 'admin' });
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (adminCount > 0 || envPasscode) {
      return res.status(403).json({ error: 'Administrator account is already configured.' });
    }

    const fullName = requireString(req.body.fullName, 2, 100) || 'Platform Administrator';
    const email = requireString(req.body.email, 5, 120)?.toLowerCase();
    const password = requireString(req.body.password, 8, 100);

    if (!email || !isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Valid admin email and password (min 8 chars) required.' });
    }

    const existing = await repo('users').findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already in use.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await repo('users').create({
      fullName,
      email,
      passwordHash,
      role: 'admin',
      onboardingCompleted: true,
      lastLoginAt: new Date().toISOString(),
    });

    await repo('admin_audit_logs').create({
      adminId: admin._id,
      adminEmail: admin.email,
      action: 'ADMIN_ACCOUNT_CLAIMED',
      targetCollection: 'users',
      targetId: admin._id,
      details: 'First-run administrator credential claimed and hashed.',
    });

    const token = signToken({
      id: admin._id,
      email: admin.email,
      role: 'admin',
      fullName: admin.fullName,
    });

    return res.status(201).json({
      token,
      user: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: 'admin',
        onboardingCompleted: true,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Admin setup failed.' });
  }
}

export async function loginAdmin(req: Request, res: Response) {
  try {
    const email = requireString(req.body.email, 5, 120)?.toLowerCase();
    const password = requireString(req.body.password, 1, 100);

    if (!email || !password) {
      return res.status(400).json({ error: 'Admin email and password/passcode are required.' });
    }

    // Check configured ADMIN_PASSCODE override if set
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let admin = await repo('users').findOne({ email, role: 'admin' });

    if (envPasscode && password === envPasscode) {
      if (!admin) {
        const passwordHash = await bcrypt.hash(envPasscode, 10);
        admin = await repo('users').create({
          fullName: 'SchemeSense Admin',
          email,
          passwordHash,
          role: 'admin',
          onboardingCompleted: true,
          lastLoginAt: new Date().toISOString(),
        });
      }
      const token = signToken({
        id: admin._id,
        email: admin.email,
        role: 'admin',
        fullName: admin.fullName,
      });
      return res.json({
        token,
        user: {
          id: admin._id,
          fullName: admin.fullName,
          email: admin.email,
          role: 'admin',
          onboardingCompleted: true,
        },
      });
    }

    if (!admin) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    await repo('users').updateById(admin._id, { lastLoginAt: new Date().toISOString() });

    const token = signToken({
      id: admin._id,
      email: admin.email,
      role: 'admin',
      fullName: admin.fullName,
    });

    return res.json({
      token,
      user: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: 'admin',
        onboardingCompleted: true,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Admin login failed.' });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const user = await repo('users').findById(req.user.id);
  const profile = await repo('student_profiles').findOne({ userId: req.user.id });
  return res.json({
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      onboardingCompleted: Boolean(user.onboardingCompleted),
    },
    profile,
  });
}
