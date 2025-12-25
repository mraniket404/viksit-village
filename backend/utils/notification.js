const User = require('../models/User');
const Village = require('../models/Village');

class NotificationService {
  // Send push notification
  static async sendPushNotification(userId, title, message, data = {}) {
    try {
      const user = await User.findById(userId);
      
      if (!user || !user.fcmToken) {
        return false;
      }

      // In production, integrate with FCM (Firebase Cloud Messaging)
      // This is a placeholder implementation
      console.log(`📱 Push Notification to ${user.name || user.phone}:`);
      console.log(`   Title: ${title}`);
      console.log(`   Message: ${message}`);
      console.log(`   Data:`, data);

      return true;
    } catch (error) {
      console.error('Error sending push notification:', error);
      return false;
    }
  }

  // Send SMS notification (placeholder)
  static async sendSMS(phone, message) {
    try {
      // In production, integrate with Twilio or other SMS service
      console.log(`📱 SMS to ${phone}: ${message}`);
      return true;
    } catch (error) {
      console.error('Error sending SMS:', error);
      return false;
    }
  }

  // Notify about new complaint
  static async notifyNewComplaint(complaint) {
    try {
      const village = await Village.findById(complaint.village)
        .populate('sarpanch', 'fcmToken phone');
      
      if (!village) return;

      // Notify sarpanch
      if (village.sarpanch) {
        await this.sendPushNotification(
          village.sarpanch._id,
          '📢 New Complaint',
          `New ${complaint.priority} priority complaint: ${complaint.title}`,
          {
            type: 'new_complaint',
            complaintId: complaint._id,
            category: complaint.category,
            priority: complaint.priority
          }
        );

        // Also send SMS if urgent
        if (complaint.priority === 'urgent' || complaint.priority === 'high') {
          await this.sendSMS(
            village.sarpanch.phone,
            `URGENT: New ${complaint.category} complaint in ${village.name}. Please check app.`
          );
        }
      }

      // Notify all village admins
      const admins = await User.find({
        village: complaint.village,
        role: 'admin',
        isActive: true
      });

      for (const admin of admins) {
        await this.sendPushNotification(
          admin._id,
          '📢 New Complaint Reported',
          `New complaint in ${village.name}: ${complaint.title}`,
          {
            type: 'new_complaint_admin',
            complaintId: complaint._id
          }
        );
      }

    } catch (error) {
      console.error('Error notifying new complaint:', error);
    }
  }

  // Notify about new voting
  static async notifyNewVoting(work) {
    try {
      const village = await Village.findById(work.village);
      if (!village) return;

      // Get all active villagers
      const villagers = await User.find({
        village: work.village,
        role: 'villager',
        isActive: true,
        fcmToken: { $exists: true, $ne: null }
      }).select('_id fcmToken');

      const title = '🗳️ New Community Voting';
      const message = `Vote on completed work: ${work.title}`;
      const data = {
        type: 'new_voting',
        workId: work._id,
        deadline: work.voting.endDate
      };

      // Send notifications in batches
      const batchSize = 100;
      for (let i = 0; i < villagers.length; i += batchSize) {
        const batch = villagers.slice(i, i + batchSize);
        
        for (const villager of batch) {
          await this.sendPushNotification(villager._id, title, message, data);
        }
      }

    } catch (error) {
      console.error('Error notifying new voting:', error);
    }
  }

  // Notify about voting result
  static async notifyVotingResult(work, result) {
    try {
      const village = await Village.findById(work.village);
      if (!village) return;

      // Get all villagers who voted
      const Vote = require('../models/Vote');
      const voters = await Vote.find({ work: work._id }).distinct('user');

      const title = result === 'approved' ? '🎉 Work Approved!' : '⚠️ Work Needs Improvement';
      const message = result === 'approved' 
        ? `Community approved "${work.title}" with ${work.results.approvalRate}% votes`
        : `"${work.title}" rejected. Needs ${village.settings.minApprovalRate}% approval but got ${work.results.approvalRate}%`;

      const data = {
        type: 'voting_result',
        workId: work._id,
        result: result,
        approvalRate: work.results.approvalRate
      };

      // Notify voters
      for (const voterId of voters) {
        await this.sendPushNotification(voterId, title, message, data);
      }

      // Notify sarpanch
      const sarpanch = await User.findById(work.sarpanch);
      if (sarpanch) {
        const sarpanchMessage = result === 'approved'
          ? `Your work "${work.title}" was approved by community! Village rating increased.`
          : `Your work "${work.title}" was rejected. Please redo as per feedback.`;
        
        await this.sendPushNotification(
          sarpanch._id,
          title,
          sarpanchMessage,
          data
        );
      }

    } catch (error) {
      console.error('Error notifying voting result:', error);
    }
  }

  // Notify about complaint status change
  static async notifyComplaintStatus(complaint, oldStatus, newStatus) {
    try {
      const user = await User.findById(complaint.user);
      if (!user) return;

      const statusMessages = {
        'assigned': 'Your complaint has been assigned to Sarpanch',
        'in_progress': 'Work on your complaint has started',
        'completed': 'Work on your complaint is completed. Please vote!',
        'rejected': 'Your complaint has been rejected'
      };

      const message = statusMessages[newStatus];
      if (!message) return;

      await this.sendPushNotification(
        user._id,
        '📋 Complaint Status Update',
        `${message}: ${complaint.title}`,
        {
          type: 'complaint_status',
          complaintId: complaint._id,
          oldStatus,
          newStatus
        }
      );

    } catch (error) {
      console.error('Error notifying complaint status:', error);
    }
  }

  // Notify about daily voting reminder
  static async sendDailyVotingReminder(villageId) {
    try {
      const activeVotings = await require('../models/Work').find({
        village: villageId,
        status: 'voting_in_progress',
        'voting.endDate': { $gt: new Date() }
      }).select('title voting.endDate');

      if (activeVotings.length === 0) return;

      const village = await Village.findById(villageId);
      const villagers = await User.find({
        village: villageId,
        role: 'villager',
        isActive: true,
        fcmToken: { $exists: true, $ne: null }
      }).select('_id');

      const title = '🗳️ Voting Reminder';
      const message = `${activeVotings.length} active voting(s) in ${village.name}. Your vote matters!`;

      for (const villager of villagers) {
        await this.sendPushNotification(
          villager._id,
          title,
          message,
          {
            type: 'voting_reminder',
            count: activeVotings.length
          }
        );
      }

    } catch (error) {
      console.error('Error sending voting reminder:', error);
    }
  }

  // Notify about leaderboard update
  static async notifyLeaderboardUpdate(village, oldRank, newRank) {
    try {
      if (oldRank === newRank) return;

      const admins = await User.find({
        village: village._id,
        role: { $in: ['admin', 'sarpanch'] },
        isActive: true
      });

      const title = '🏆 Leaderboard Update';
      const message = oldRank < newRank
        ? `🎉 ${village.name} moved up to rank #${newRank} from #${oldRank}!`
        : `⚠️ ${village.name} moved down to rank #${newRank} from #${oldRank}`;

      for (const admin of admins) {
        await this.sendPushNotification(
          admin._id,
          title,
          message,
          {
            type: 'leaderboard_update',
            villageId: village._id,
            oldRank,
            newRank,
            villageName: village.name
          }
        );
      }

    } catch (error) {
      console.error('Error notifying leaderboard update:', error);
    }
  }
}

module.exports = NotificationService;