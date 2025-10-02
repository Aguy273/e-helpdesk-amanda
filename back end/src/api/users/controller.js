const prisma = require('../../database/db');

module.exports = {
  get: async (req, res) => {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          createdAt: true,
          updatedAt: true,
          hireDate: true,
        },
      });

      console.log('Fetched users:', users);

      return res.json({
        success: true,
        message: 'Users retrieved successfully',
        data: users,
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
  create: async (req, res) => {
    try {
      const { name, email, phone, password, roleId, hireDate } = req.body;

      const newUser = await prisma.user.create({
        data: {
          name,
          email,
          phone,
          password,
          roleId,
          hireDate,
        },
      });
      return res.status(201).json({
        success: true,
        message: 'User created successfully',
        user: newUser,
      });
    } catch (error) {
      console.error('Error creating user:', error);
      return res
        .status(500)
        .json({ success: false, error: 'Internal server error' });
    }
  },

  destroy: async (req, res) => {
    const { id } = req.params;
    try {
      const user = await prisma.user.findUnique({
        where: { id },
      });
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found' });
      }
      await prisma.user.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      return res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      return res
        .status(500)
        .json({ success: false, error: 'Internal server error' });
    }
  },
};
